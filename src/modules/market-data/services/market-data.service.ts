import { HttpService } from '@nestjs/axios';
import { Injectable, Logger, OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import WebSocket from 'ws';
import { firstValueFrom } from 'rxjs';
import {
  MARKET_DATA_HEARTBEAT_INTERVAL_MS,
  MARKET_DATA_RECONNECT_BASE_DELAY_MS,
  MARKET_DATA_RECONNECT_MAX_DELAY_MS,
  MARKET_DATA_STALE_TIMEOUT_MS,
  UPSTOX_MARKET_DATA_AUTHORIZE_PATH,
} from '../constants/market-data.constants';
import {
  MarketDataMode,
  MarketDataStatus,
  MarketDataSubscription,
  NormalizedMarketTick,
  UpstoxAuthorizeResponse,
} from '../interfaces/market-data.interface';
import { UpstoxTokenRepository } from '../../upstox/services/upstox-token.repository';
import { UPSTOX_DEFAULT_BASE_URL } from '../../upstox/constants/upstox.constants';
import { MarketDataDecoder } from '../utils/market-data-decoder.util';
import { normalizeMarketDataMessage } from '../utils/market-data-normalizer.util';
import { InstrumentService } from '../../instruments/services/instrument.service';
import { InstrumentSyncService } from '../../instruments/services/instrument-sync.service';

const SCANNER_SUBSCRIPTION_LIMIT = 2_000;
const CONNECTION_TIMEOUT_MS = 20_000;

type MarketDataBroadcaster = (event: string, payload: unknown, room?: string) => void;

interface UserConnectionState {
  userId: string;
  ws?: WebSocket;
  connected: boolean;
  connecting: boolean;
  manuallyClosed: boolean;
  reconnectAttempts: number;
  subscriptions: Map<MarketDataMode, Set<string>>;
  reconnectTimer?: NodeJS.Timeout;
  heartbeatTimer?: NodeJS.Timeout;
  lastMessageAt?: Date;
  lastError?: string;
  confirmedSubscriptions: Set<string>;
}

@Injectable()
export class MarketDataService implements OnModuleDestroy {
  private readonly logger = new Logger(MarketDataService.name);
  private readonly decoder = new MarketDataDecoder();
  private readonly connections = new Map<string, UserConnectionState>();
  private broadcaster?: MarketDataBroadcaster;
  /** Bounded local feed cache used by the analysis services; it never replaces persisted candle history. */
  private readonly recentTicks = new Map<string, NormalizedMarketTick[]>();

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
    private readonly upstoxTokenRepository: UpstoxTokenRepository,
    private readonly instrumentService: InstrumentService,
    private readonly instrumentSyncService: InstrumentSyncService,
  ) {}

  setBroadcaster(broadcaster: MarketDataBroadcaster) {
    this.broadcaster = broadcaster;
  }

  async subscribe(subscription: MarketDataSubscription) {
    const state = this.getOrCreateState(subscription.userId);
    const instrumentKeys = this.unique(subscription.instrumentKeys);
    const bucket = this.getSubscriptionBucket(state, subscription.mode);

    for (const instrumentKey of instrumentKeys) {
      bucket.add(instrumentKey);
    }

    await this.ensureConnected(state);

    if (state.connected) {
      this.sendSubscription(state, 'sub', subscription.mode, instrumentKeys);
    }

    return this.getStatus(subscription.userId);
  }

  unsubscribe(subscription: MarketDataSubscription) {
    const state = this.getOrCreateState(subscription.userId);
    const bucket = this.getSubscriptionBucket(state, subscription.mode);
    const instrumentKeys = this.unique(subscription.instrumentKeys);

    for (const instrumentKey of instrumentKeys) {
      bucket.delete(instrumentKey);
    }

    if (state.connected) {
      this.sendSubscription(state, 'unsub', subscription.mode, instrumentKeys);
    }

    return this.getStatus(subscription.userId);
  }

  async connect(userId: string) {
    const state = this.getOrCreateState(userId);
    await this.ensureScannerSubscriptions(state);
    await this.ensureConnected(state);
    await this.waitForConnection(state);
    return this.getStatus(userId);
  }

  disconnect(userId: string) {
    const state = this.getOrCreateState(userId);
    state.manuallyClosed = true;
    this.clearTimers(state);
    state.ws?.close(1000, 'Client requested disconnect');
    state.ws = undefined;
    state.connected = false;
    state.connecting = false;

    this.emitStatus(state);
    return this.getStatus(userId);
  }

  getStatus(userId?: string): MarketDataStatus | MarketDataStatus[] {
    if (userId) {
      return this.toStatus(this.getOrCreateState(userId));
    }

    return [...this.connections.values()].map((state) => this.toStatus(state));
  }

  getRecentTicks(instrumentKey: string): NormalizedMarketTick[] {
    return this.recentTicks.get(instrumentKey) ?? [];
  }

  getLatestTicks(): NormalizedMarketTick[] {
    return [...this.recentTicks.values()].map((ticks) => ticks[ticks.length - 1]).filter(Boolean);
  }

  onModuleDestroy() {
    for (const state of this.connections.values()) {
      state.manuallyClosed = true;
      this.clearTimers(state);
      state.ws?.terminate();
    }
  }

  private async ensureConnected(state: UserConnectionState) {
    if (state.connected || state.connecting) {
      return;
    }

    state.connecting = true;
    state.manuallyClosed = false;
    state.lastError = undefined;
    this.emitStatus(state);

    try {
      const url = await this.getAuthorizedWebSocketUrl(state.userId);
      this.openWebSocket(state, url);
    } catch (error) {
      state.connecting = false;
      this.handleConnectionError(state, error);
    }
  }

  private openWebSocket(state: UserConnectionState, url: string) {
    this.logger.log(`Opening WebSocket userId=${state.userId}`);
    const ws = new WebSocket(url, {
      followRedirects: true,
      handshakeTimeout: 15_000,
      perMessageDeflate: false,
    });
    state.ws = ws;

    ws.on('open', () => {
      state.connected = true;
      state.connecting = false;
      state.reconnectAttempts = 0;
      this.logger.log(`WebSocket Connected userId=${state.userId}`);
      this.emitStatus(state);
      this.startHeartbeat(state);
      this.resubscribeAll(state);
    });

    ws.on('message', (data) => {
      void this.handleMessage(state, data);
    });

    ws.on('pong', () => {
      state.lastMessageAt = new Date();
      this.emit('market:heartbeat', { userId: state.userId, at: state.lastMessageAt.toISOString() });
    });

    ws.on('error', (error) => {
      this.handleConnectionError(state, error);
    });

    ws.on('close', (code, reason) => {
      state.connected = false;
      state.connecting = false;
      this.clearTimers(state);
      this.logger.warn(`WebSocket Closed userId=${state.userId} code=${code} reason=${reason.toString()}`);
      this.emitStatus(state);

      if (!state.manuallyClosed && this.hasSubscriptions(state)) {
        this.scheduleReconnect(state);
      }
    });
  }

  private async handleMessage(state: UserConnectionState, data: WebSocket.RawData) {
    state.lastMessageAt = new Date();

    try {
      const buffer = Array.isArray(data)
        ? Buffer.concat(data)
        : Buffer.isBuffer(data)
          ? data
          : Buffer.from(data as ArrayBuffer);
      const decoded = await this.decoder.decode(buffer);
      const ticks = normalizeMarketDataMessage(decoded);

      if (ticks.length === 0) {
        this.emit('market:raw', { userId: state.userId, data: decoded });
        return;
      }

      for (const tick of ticks) {
        this.logger.debug(`Tick Received userId=${state.userId} instrumentKey=${tick.instrumentKey} ltp=${tick.ltp ?? 'null'}`);
        this.broadcastTick(state.userId, tick);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to decode Upstox market data message';
      state.lastError = message;
      this.logger.error(message, error instanceof Error ? error.stack : undefined);
      this.emit('market:error', { userId: state.userId, message });
    }
  }

  private broadcastTick(userId: string, tick: NormalizedMarketTick) {
    const ticks = this.recentTicks.get(tick.instrumentKey) ?? [];
    ticks.push(tick);
    if (ticks.length > 500) ticks.splice(0, ticks.length - 500);
    this.recentTicks.set(tick.instrumentKey, ticks);
    this.logger.debug(`Tick Cached instrumentKey=${tick.instrumentKey} cacheSize=${ticks.length}`);
    if (!this.getOrCreateState(userId).confirmedSubscriptions.has(tick.instrumentKey)) {
      this.getOrCreateState(userId).confirmedSubscriptions.add(tick.instrumentKey);
      this.logger.log(`Subscription Success userId=${userId} instrumentKey=${tick.instrumentKey}`);
    }
    const payload = { userId, ...tick };
    this.emit('market:data', payload);
    this.emit('market:data', payload, this.instrumentRoom(tick.instrumentKey));
  }

  private async getAuthorizedWebSocketUrl(userId: string) {
    const connection = await this.upstoxTokenRepository.getActiveConnection(userId);

    if (!connection) {
      throw new Error(`Upstox account is not connected for userId=${userId}`);
    }

    this.logger.log(`OAuth Token Loaded userId=${userId}`);

    const baseUrl = this.configService.get<string>('UPSTOX_BASE_URL', UPSTOX_DEFAULT_BASE_URL);
    const response = await firstValueFrom(
      this.httpService.get<UpstoxAuthorizeResponse>(
        new URL(UPSTOX_MARKET_DATA_AUTHORIZE_PATH, baseUrl).toString(),
        {
          timeout: 10_000,
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${connection.accessToken}`,
          },
        },
      ),
    );

    const url = response.data?.data?.authorized_redirect_uri;
    if (!url || !url.startsWith('wss://')) {
      throw new Error('Upstox authorized feed response did not contain a valid WebSocket URL');
    }

    const parsed = new URL(url);
    this.logger.log(`Authorized Feed URL userId=${userId} url=${parsed.origin}${parsed.pathname}`);
    return url;
  }

  private sendSubscription(
    state: UserConnectionState,
    method: 'sub' | 'unsub' | 'change_mode',
    mode: MarketDataMode,
    instrumentKeys: string[],
  ) {
    if (!state.ws || state.ws.readyState !== WebSocket.OPEN || instrumentKeys.length === 0) {
      return;
    }

    const payload = {
      guid: randomUUID(),
      method,
      data: {
        mode,
        instrumentKeys,
      },
    };

    state.ws.send(Buffer.from(JSON.stringify(payload)));
    this.logger.log(
      `Subscription Sent userId=${state.userId} method=${method} mode=${mode} instrumentCount=${instrumentKeys.length}`,
    );
  }

  private resubscribeAll(state: UserConnectionState) {
    for (const [mode, instrumentKeys] of state.subscriptions.entries()) {
      this.sendSubscription(state, 'sub', mode, [...instrumentKeys]);
    }
  }

  private startHeartbeat(state: UserConnectionState) {
    this.clearTimers(state);
    state.heartbeatTimer = setInterval(() => {
      if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
        return;
      }

      const lastMessageAt = state.lastMessageAt?.getTime() ?? 0;
      if (Date.now() - lastMessageAt > MARKET_DATA_STALE_TIMEOUT_MS) {
        this.logger.warn(`Upstox market data feed stale; reconnecting userId=${state.userId}`);
        state.ws.terminate();
        return;
      }

      state.ws.ping();
    }, MARKET_DATA_HEARTBEAT_INTERVAL_MS);
  }

  private scheduleReconnect(state: UserConnectionState) {
    this.clearTimers(state);
    state.reconnectAttempts += 1;
    const delay = Math.min(
      MARKET_DATA_RECONNECT_BASE_DELAY_MS * 2 ** (state.reconnectAttempts - 1),
      MARKET_DATA_RECONNECT_MAX_DELAY_MS,
    );

    this.logger.log(`Scheduling Upstox market data reconnect userId=${state.userId} delayMs=${delay}`);
    state.reconnectTimer = setTimeout(() => {
      void this.ensureConnected(state);
    }, delay);
  }

  private handleConnectionError(state: UserConnectionState, error: unknown) {
    const message = error instanceof Error ? error.message : 'Upstox market data connection error';
    state.lastError = message;
    this.logger.error(
      `Upstox market data error userId=${state.userId}: ${message}`,
      error instanceof Error ? error.stack : undefined,
    );
    this.emit('market:error', { userId: state.userId, message });

    if (!state.manuallyClosed && !state.connected && this.hasSubscriptions(state)) {
      this.scheduleReconnect(state);
    }
  }

  private getOrCreateState(userId: string): UserConnectionState {
    const existing = this.connections.get(userId);
    if (existing) {
      return existing;
    }

    const state: UserConnectionState = {
      userId,
      connected: false,
      connecting: false,
      manuallyClosed: false,
      reconnectAttempts: 0,
      subscriptions: new Map(),
      confirmedSubscriptions: new Set(),
    };
    this.connections.set(userId, state);

    return state;
  }

  private getSubscriptionBucket(state: UserConnectionState, mode: MarketDataMode) {
    const existing = state.subscriptions.get(mode);
    if (existing) {
      return existing;
    }

    const bucket = new Set<string>();
    state.subscriptions.set(mode, bucket);
    return bucket;
  }

  private hasSubscriptions(state: UserConnectionState) {
    return [...state.subscriptions.values()].some((instrumentKeys) => instrumentKeys.size > 0);
  }

  private toStatus(state: UserConnectionState): MarketDataStatus {
    return {
      connected: state.connected,
      connecting: state.connecting,
      reconnectAttempts: state.reconnectAttempts,
      subscriptions: [...state.subscriptions.entries()].map(([mode, instrumentKeys]) => ({
        userId: state.userId,
        mode,
        instrumentKeys: [...instrumentKeys],
      })),
      lastMessageAt: state.lastMessageAt?.toISOString() ?? null,
      lastError: state.lastError ?? null,
    };
  }

  private emitStatus(state: UserConnectionState) {
    this.emit('market:status', { userId: state.userId, ...this.toStatus(state) });
  }

  private emit(event: string, payload: unknown, room?: string) {
    this.broadcaster?.(event, payload, room);
  }

  private clearTimers(state: UserConnectionState) {
    if (state.reconnectTimer) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = undefined;
    }

    if (state.heartbeatTimer) {
      clearInterval(state.heartbeatTimer);
      state.heartbeatTimer = undefined;
    }
  }

  private unique(values: string[]) {
    return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  }

  private async ensureScannerSubscriptions(state: UserConnectionState) {
    if (this.hasSubscriptions(state)) {
      return;
    }

    let instrumentKeys = await this.instrumentService.findMarketDataInstrumentKeys(SCANNER_SUBSCRIPTION_LIMIT);
    if (instrumentKeys.length === 0) {
      this.logger.warn('No cached NSE equity instruments found; starting the existing Upstox instrument sync');
      await this.instrumentSyncService.syncAll();
      instrumentKeys = await this.instrumentService.findMarketDataInstrumentKeys(SCANNER_SUBSCRIPTION_LIMIT);
    }
    if (instrumentKeys.length === 0) {
      throw new ServiceUnavailableException(
        'No NSE equity instruments are available. Run the instrument sync before connecting market data.',
      );
    }

    const bucket = this.getSubscriptionBucket(state, 'full');
    instrumentKeys.forEach((instrumentKey) => bucket.add(instrumentKey));
    this.logger.log(`Prepared scanner subscription userId=${state.userId} instrumentCount=${instrumentKeys.length}`);
  }

  private async waitForConnection(state: UserConnectionState): Promise<void> {
    const deadline = Date.now() + CONNECTION_TIMEOUT_MS;
    while (state.connecting && Date.now() < deadline) {
      await new Promise<void>((resolve) => setTimeout(resolve, 50));
    }

    if (!state.connected) {
      throw new ServiceUnavailableException(
        `Upstox market data connection failed: ${state.lastError ?? 'connection closed before opening'}`,
      );
    }
  }

  private instrumentRoom(instrumentKey: string) {
    return `instrument:${instrumentKey}`;
  }
}

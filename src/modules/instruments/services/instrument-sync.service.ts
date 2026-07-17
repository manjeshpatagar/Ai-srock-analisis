import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AxiosRequestConfig } from 'axios';
import { gunzipSync } from 'zlib';
import { firstValueFrom } from 'rxjs';
import {
  INSTRUMENT_SYNC_BATCH_SIZE,
  UPSTOX_BSE_INSTRUMENTS_URL,
  UPSTOX_NSE_INSTRUMENTS_URL,
} from '../constants/instrument.constants';
import { InstrumentSyncResult, UpstoxInstrumentPayload } from '../interfaces/upstox-instrument.interface';
import { normalizeInstrument } from '../utils/instrument-normalizer.util';
import { InstrumentRepository } from './instrument.repository';

@Injectable()
export class InstrumentSyncService {
  private readonly logger = new Logger(InstrumentSyncService.name);

  private readonly feeds = [
    { exchange: 'NSE', url: UPSTOX_NSE_INSTRUMENTS_URL },
    { exchange: 'BSE', url: UPSTOX_BSE_INSTRUMENTS_URL },
  ];

  constructor(
    private readonly httpService: HttpService,
    private readonly instrumentRepository: InstrumentRepository,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async handleDailySync() {
    this.logger.log('Starting scheduled Upstox NSE/BSE instrument sync');
    await this.syncAll();
  }

  async syncAll(): Promise<InstrumentSyncResult> {
    const exchanges = this.feeds.map((feed) => feed.exchange);
    const syncRun = await this.instrumentRepository.createSyncRun(exchanges);
    let totalFetched = 0;
    let totalUpserted = 0;

    try {
      for (const feed of this.feeds) {
        const payloads = await this.downloadFeed(feed.url);
        const exchangePayloads = payloads.filter((payload) => (payload.exchange ?? feed.exchange) === feed.exchange);

        totalFetched += exchangePayloads.length;
        totalUpserted += await this.persistPayloads(exchangePayloads);

        this.logger.log(
          `Synced Upstox instruments exchange=${feed.exchange} fetched=${exchangePayloads.length}`,
        );
      }

      await this.instrumentRepository.finishSyncRun(syncRun.id, totalFetched, totalUpserted);
      return { totalFetched, totalUpserted, exchanges };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown instrument sync failure';
      await this.instrumentRepository.failSyncRun(syncRun.id, message, totalFetched, totalUpserted);
      this.logger.error(`Upstox instrument sync failed: ${message}`, error instanceof Error ? error.stack : undefined);
      throw error;
    }
  }

  private async downloadFeed(url: string): Promise<UpstoxInstrumentPayload[]> {
    const response = await this.requestWithRetry<ArrayBuffer>({
      method: 'GET',
      url,
      responseType: 'arraybuffer',
      timeout: 30_000,
      headers: {
        Accept: 'application/json, application/gzip',
      },
      decompress: false,
    });

    const json = gunzipSync(Buffer.from(response)).toString('utf8');
    const parsed = JSON.parse(json) as unknown;

    if (!Array.isArray(parsed)) {
      throw new Error(`Invalid Upstox instrument feed shape for ${url}`);
    }

    return parsed.filter(this.isValidPayload);
  }

  private async persistPayloads(payloads: UpstoxInstrumentPayload[]) {
    let total = 0;

    for (let index = 0; index < payloads.length; index += INSTRUMENT_SYNC_BATCH_SIZE) {
      const batch = payloads.slice(index, index + INSTRUMENT_SYNC_BATCH_SIZE).map(normalizeInstrument);
      total += await this.instrumentRepository.upsertMany(batch);
    }

    return total;
  }

  private async requestWithRetry<T>(requestConfig: AxiosRequestConfig, maxRetries = 2): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const response = await firstValueFrom(this.httpService.request<T>(requestConfig));
        return response.data;
      } catch (error) {
        lastError = error;
        this.logger.warn(`Instrument feed download failed attempt=${attempt + 1} url=${requestConfig.url}`);

        if (attempt === maxRetries) {
          throw error;
        }

        await new Promise((resolve) => {
          setTimeout(resolve, 500 * 2 ** attempt);
        });
      }
    }

    throw lastError;
  }

  private isValidPayload(payload: unknown): payload is UpstoxInstrumentPayload {
    return (
      typeof payload === 'object' &&
      payload !== null &&
      'instrument_key' in payload &&
      typeof (payload as UpstoxInstrumentPayload).instrument_key === 'string'
    );
  }
}

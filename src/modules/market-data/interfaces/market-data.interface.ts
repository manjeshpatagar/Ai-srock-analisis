export type MarketDataMode = 'ltpc' | 'full' | 'option_greeks' | 'full_d30';

export interface MarketDataSubscription {
  userId: string;
  mode: MarketDataMode;
  instrumentKeys: string[];
}

export interface UpstoxAuthorizeResponse {
  status: string;
  data: {
    authorized_redirect_uri: string;
  };
}

export interface NormalizedMarketTick {
  instrumentKey: string;
  timestamp: number | null;
  ltp: number | null;
  closePrice: number | null;
  lastTradedQuantity: number | null;
  volume: number | null;
  ohlc: Array<{
    interval: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number | null;
    timestamp: number | null;
  }>;
  raw: unknown;
}

export interface MarketDataStatus {
  connected: boolean;
  connecting: boolean;
  reconnectAttempts: number;
  subscriptions: MarketDataSubscription[];
  lastMessageAt: string | null;
  lastError: string | null;
}

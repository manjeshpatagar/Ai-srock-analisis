export interface UpstoxInstrumentPayload {
  instrument_key: string;
  exchange?: string;
  trading_symbol?: string;
  underlying_symbol?: string;
  symbol?: string;
  name?: string;
  short_name?: string;
  isin?: string;
  tick_size?: number;
  lot_size?: number;
  expiry?: number | string;
  strike_price?: number;
  strike?: number;
  instrument_type?: string;
  segment?: string;
  [key: string]: unknown;
}

export interface InstrumentSyncResult {
  totalFetched: number;
  totalUpserted: number;
  exchanges: string[];
}

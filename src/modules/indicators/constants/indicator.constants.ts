export const INDICATOR_TYPES = [
  'EMA',
  'SMA',
  'RSI',
  'MACD',
  'ADX',
  'ATR',
  'VWAP',
  'BOLLINGER_BANDS',
  'SUPERTREND',
  'ICHIMOKU',
  'OBV',
  'CCI',
  'MFI',
  'WILLIAMS_R',
  'STOCHASTIC_RSI',
] as const;

export type IndicatorType = (typeof INDICATOR_TYPES)[number];

export const INDICATOR_DEFAULT_LIMIT = 25;
export const INDICATOR_MAX_LIMIT = 100;
export const INDICATOR_SCHEDULER_CRON = '*/5 * * * *';

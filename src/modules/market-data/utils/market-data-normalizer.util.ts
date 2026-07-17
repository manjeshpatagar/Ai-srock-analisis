import { NormalizedMarketTick } from '../interfaces/market-data.interface';

interface LtpcLike {
  ltp?: number;
  ltt?: number | string;
  ltq?: number | string;
  cp?: number;
}

interface OhlcLike {
  interval?: string;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  vol?: number | string;
  ts?: number | string;
}

export function normalizeMarketDataMessage(decoded: unknown): NormalizedMarketTick[] {
  if (!isRecord(decoded) || !isRecord(decoded.feeds)) {
    return [];
  }

  return Object.entries(decoded.feeds)
    .map(([instrumentKey, feed]) => normalizeFeed(instrumentKey, feed, decoded.currentTs))
    .filter((tick): tick is NormalizedMarketTick => tick !== null);
}

function normalizeFeed(instrumentKey: string, feed: unknown, currentTs: unknown): NormalizedMarketTick | null {
  if (!isRecord(feed)) {
    return null;
  }

  const ltpc = extractLtpc(feed);
  const ohlc = extractOhlc(feed);
  const volume = extractVolume(feed, ohlc);

  return {
    instrumentKey,
    timestamp: toNullableNumber(currentTs),
    ltp: toNullableNumber(ltpc?.ltp),
    closePrice: toNullableNumber(ltpc?.cp),
    lastTradedQuantity: toNullableNumber(ltpc?.ltq),
    volume,
    ohlc,
    raw: feed,
  };
}

function extractLtpc(feed: Record<string, unknown>): LtpcLike | null {
  if (isRecord(feed.ltpc)) {
    return feed.ltpc;
  }

  if (isRecord(feed.firstLevelWithGreeks) && isRecord(feed.firstLevelWithGreeks.ltpc)) {
    return feed.firstLevelWithGreeks.ltpc;
  }

  const fullFeed = feed.fullFeed;
  if (isRecord(fullFeed) && isRecord(fullFeed.marketFF) && isRecord(fullFeed.marketFF.ltpc)) {
    return fullFeed.marketFF.ltpc;
  }

  if (isRecord(fullFeed) && isRecord(fullFeed.indexFF) && isRecord(fullFeed.indexFF.ltpc)) {
    return fullFeed.indexFF.ltpc;
  }

  return null;
}

function extractOhlc(feed: Record<string, unknown>): NormalizedMarketTick['ohlc'] {
  const fullFeed = feed.fullFeed;
  const marketOhlc =
    isRecord(fullFeed) && isRecord(fullFeed.marketFF) && isRecord(fullFeed.marketFF.marketOHLC)
      ? fullFeed.marketFF.marketOHLC
      : isRecord(fullFeed) && isRecord(fullFeed.indexFF) && isRecord(fullFeed.indexFF.marketOHLC)
        ? fullFeed.indexFF.marketOHLC
        : null;

  if (!isRecord(marketOhlc) || !Array.isArray(marketOhlc.ohlc)) {
    return [];
  }

  return marketOhlc.ohlc.filter(isRecord).map((item: OhlcLike) => ({
    interval: item.interval ?? '',
    open: item.open ?? 0,
    high: item.high ?? 0,
    low: item.low ?? 0,
    close: item.close ?? 0,
    volume: toNullableNumber(item.vol),
    timestamp: toNullableNumber(item.ts),
  }));
}

function extractVolume(feed: Record<string, unknown>, ohlc: NormalizedMarketTick['ohlc']): number | null {
  if (isRecord(feed.firstLevelWithGreeks)) {
    return toNullableNumber(feed.firstLevelWithGreeks.vtt);
  }

  const fullFeed = feed.fullFeed;
  if (isRecord(fullFeed) && isRecord(fullFeed.marketFF)) {
    return toNullableNumber(fullFeed.marketFF.vtt);
  }

  const dayOhlc = ohlc.find((item) => item.interval === '1d');
  return dayOhlc?.volume ?? null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toNullableNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

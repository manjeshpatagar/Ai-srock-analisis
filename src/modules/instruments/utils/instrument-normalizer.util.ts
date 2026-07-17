import { Prisma } from '@prisma/client';
import { UpstoxInstrumentPayload } from '../interfaces/upstox-instrument.interface';

export function normalizeInstrument(payload: UpstoxInstrumentPayload): Prisma.InstrumentUpsertArgs['create'] {
  const symbol = payload.trading_symbol ?? payload.symbol ?? payload.underlying_symbol ?? payload.instrument_key;

  return {
    instrumentKey: payload.instrument_key,
    exchange: payload.exchange ?? inferExchange(payload.instrument_key),
    symbol,
    companyName: payload.name ?? payload.short_name ?? null,
    isin: payload.isin ?? null,
    tickSize: toOptionalNumber(payload.tick_size),
    lotSize: toOptionalInteger(payload.lot_size),
    expiry: toOptionalDate(payload.expiry),
    strike: toOptionalNumber(payload.strike_price ?? payload.strike),
    instrumentType: payload.instrument_type ?? null,
    segment: payload.segment ?? null,
    raw: payload as Prisma.InputJsonValue,
    syncedAt: new Date(),
  };
}

function inferExchange(instrumentKey: string): string {
  return instrumentKey.startsWith('BSE_') ? 'BSE' : 'NSE';
}

function toOptionalNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function toOptionalInteger(value: unknown): number | null {
  const numberValue = toOptionalNumber(value);
  return numberValue === null ? null : Math.trunc(numberValue);
}

function toOptionalDate(value: unknown): Date | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value);
  }

  if (typeof value === 'string' && value.trim()) {
    const parsedNumber = Number(value);
    const parsedDate = Number.isFinite(parsedNumber) ? new Date(parsedNumber) : new Date(value);
    return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
  }

  return null;
}

import { normalizeInstrument } from './instrument-normalizer.util';

describe('normalizeInstrument', () => {
  it('maps Upstox equity payload fields to the local instrument model', () => {
    const instrument = normalizeInstrument({
      segment: 'NSE_EQ',
      name: 'RELIANCE INDUSTRIES LTD',
      exchange: 'NSE',
      isin: 'INE002A01018',
      instrument_type: 'EQ',
      instrument_key: 'NSE_EQ|INE002A01018',
      lot_size: 1,
      tick_size: 5,
      trading_symbol: 'RELIANCE',
    });

    expect(instrument).toMatchObject({
      instrumentKey: 'NSE_EQ|INE002A01018',
      exchange: 'NSE',
      symbol: 'RELIANCE',
      companyName: 'RELIANCE INDUSTRIES LTD',
      isin: 'INE002A01018',
      lotSize: 1,
      tickSize: 5,
      instrumentType: 'EQ',
      segment: 'NSE_EQ',
    });
  });

  it('maps derivatives expiry and strike fields', () => {
    const instrument = normalizeInstrument({
      exchange: 'BSE',
      instrument_key: 'BSE_FO|123',
      trading_symbol: 'SENSEX 80000 CE 31 JUL 26',
      name: 'SENSEX',
      expiry: 1785522600000,
      strike_price: 80000,
      instrument_type: 'CE',
    });

    expect(instrument.expiry).toEqual(new Date(1785522600000));
    expect(instrument.strike).toBe(80000);
  });
});

import { normalizeMarketDataMessage } from './market-data-normalizer.util';

describe('normalizeMarketDataMessage', () => {
  it('normalizes LTPC ticks', () => {
    const ticks = normalizeMarketDataMessage({
      type: 'live_feed',
      currentTs: 1740729566039,
      feeds: {
        'NSE_EQ|INE002A01018': {
          ltpc: {
            ltp: 1420.5,
            ltt: 1740729552723,
            ltq: 10,
            cp: 1410,
          },
        },
      },
    });

    expect(ticks).toEqual([
      expect.objectContaining({
        instrumentKey: 'NSE_EQ|INE002A01018',
        timestamp: 1740729566039,
        ltp: 1420.5,
        closePrice: 1410,
        lastTradedQuantity: 10,
        volume: null,
      }),
    ]);
  });

  it('normalizes full feed volume and OHLC', () => {
    const ticks = normalizeMarketDataMessage({
      currentTs: '1740727891739',
      feeds: {
        'NSE_FO|45450': {
          fullFeed: {
            marketFF: {
              ltpc: {
                ltp: 213.75,
                cp: 494.05,
              },
              marketOHLC: {
                ohlc: [
                  {
                    interval: '1d',
                    open: 400,
                    high: 400,
                    low: 208.7,
                    close: 213.75,
                    vol: '779400',
                    ts: '1740681000000',
                  },
                ],
              },
              vtt: '779625',
            },
          },
        },
      },
    });

    expect(ticks[0]).toMatchObject({
      instrumentKey: 'NSE_FO|45450',
      ltp: 213.75,
      volume: 779625,
      ohlc: [
        {
          interval: '1d',
          open: 400,
          high: 400,
          low: 208.7,
          close: 213.75,
          volume: 779400,
          timestamp: 1740681000000,
        },
      ],
    });
  });
});

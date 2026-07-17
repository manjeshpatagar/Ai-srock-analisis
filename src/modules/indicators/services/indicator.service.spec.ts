import { IndicatorService } from './indicator.service';

describe('IndicatorService', () => {
  it('calculates a stable indicator payload from candles', () => {
    const service = new IndicatorService();
    const candles = Array.from({ length: 60 }, (_, index) => ({
      timestamp: 1_700_000_000_000 + index * 60_000,
      open: 100 + index,
      high: 101 + index,
      low: 99 + index,
      close: 100 + index,
      volume: 1_000 + index * 10,
    }));
    const result = service.calculate(candles);
    expect(result.latest.close).toBe(159);
    expect(result.ema[20]).toBeGreaterThan(0);
    expect(result.rsi).toBeGreaterThan(50);
    expect(result.pivotPoints.resistance1).toBeGreaterThan(result.pivotPoints.support1);
  });
});

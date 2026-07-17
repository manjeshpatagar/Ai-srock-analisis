import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MarketDataService } from '../../market-data/services/market-data.service';
import { IndicatorService, Candle } from '../services/indicator.service';

@ApiTags('Indicators')
@Controller('indicators')
export class IndicatorController {
  constructor(private readonly indicators: IndicatorService, private readonly marketData: MarketDataService) {}
  @Get(':symbol') @ApiOperation({ summary: 'Calculate technical indicators from the recent live feed cache.' })
  get(@Param('symbol') symbol: string) {
    const candles: Candle[] = this.marketData.getRecentTicks(symbol).map(t => {
      const bar=t.ohlc[0]; const price=t.ltp ?? t.closePrice ?? 0;
      return { timestamp:t.timestamp ?? Date.now(), open:bar?.open ?? price, high:bar?.high ?? price, low:bar?.low ?? price, close:bar?.close ?? price, volume:bar?.volume ?? t.volume ?? 0 };
    });
    if (!candles.length) throw new NotFoundException('No live market data is cached for this instrument. Subscribe to the feed first.');
    return { instrumentKey:symbol, asOf:new Date(candles.at(-1)!.timestamp).toISOString(), ...this.indicators.calculate(candles) };
  }
}

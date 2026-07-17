import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AnalysisService } from '../services/analysis.service';
@ApiTags('Analysis')
@Controller()
export class MarketStructureController {
  constructor(private readonly analysis: AnalysisService) {}
  @Get('trend/:symbol') trend(@Param('symbol') symbol:string) { const a=this.analysis.analyze(symbol); return {symbol,asOf:a.asOf,trend:a.trend,signal:a.signal,confidence:a.confidence}; }
  @Get('support-resistance/:symbol') levels(@Param('symbol') symbol:string) { const a=this.analysis.analyze(symbol); return {symbol,asOf:a.asOf,support:a.support,resistance:a.resistance,pivotPoints:a.indicators.pivotPoints}; }
}

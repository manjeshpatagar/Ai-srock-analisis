import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AnalysisService } from '../services/analysis.service';
@ApiTags('Analysis') @Controller('analysis')
export class AnalysisController { constructor(private readonly analysis: AnalysisService) {}
  @Get(':symbol') @ApiOperation({ summary: 'Generate an explainable, non-executable stock-analysis recommendation.' }) get(@Param('symbol') symbol:string){ return this.analysis.analyze(symbol); }
  @Get('live/:symbol') @ApiOperation({ summary: 'Get analysis generated from the current live cache.' }) live(@Param('symbol') symbol:string){ return this.analysis.analyze(symbol); }
}

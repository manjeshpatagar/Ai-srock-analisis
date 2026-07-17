import { Module } from '@nestjs/common';
import { IndicatorModule } from '../indicators/indicator.module';
import { MarketDataModule } from '../market-data/market-data.module';
import { AnalysisController } from './controllers/analysis.controller';
import { MarketStructureController } from './controllers/market-structure.controller';
import { AnalysisService } from './services/analysis.service';
@Module({imports:[MarketDataModule,IndicatorModule],controllers:[AnalysisController,MarketStructureController],providers:[AnalysisService],exports:[AnalysisService]}) export class AnalysisModule {}

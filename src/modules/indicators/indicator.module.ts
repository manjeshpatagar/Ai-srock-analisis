import { Module } from '@nestjs/common';
import { MarketDataModule } from '../market-data/market-data.module';
import { IndicatorController } from './controllers/indicator.controller';
import { IndicatorService } from './services/indicator.service';

@Module({ imports: [MarketDataModule], controllers: [IndicatorController], providers: [IndicatorService], exports: [IndicatorService] })
export class IndicatorModule {}

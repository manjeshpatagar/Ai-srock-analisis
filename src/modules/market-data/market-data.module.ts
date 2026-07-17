import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { MarketDataController } from './controllers/market-data.controller';
import { MarketDataGateway } from './gateways/market-data.gateway';
import { MarketDataService } from './services/market-data.service';
import { UpstoxModule } from '../upstox/upstox.module';
import { InstrumentModule } from '../instruments/instrument.module';

@Module({
  imports: [HttpModule, UpstoxModule, InstrumentModule],
  controllers: [MarketDataController],
  providers: [MarketDataGateway, MarketDataService],
  exports: [MarketDataService],
})
export class MarketDataModule {}

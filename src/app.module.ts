import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './common/prisma/prisma.module';
import { InstrumentModule } from './modules/instruments/instrument.module';
import { IndicatorModule } from './modules/indicators/indicator.module';
import { MarketDataModule } from './modules/market-data/market-data.module';
import { UpstoxModule } from './modules/upstox/upstox.module';
import { AnalysisModule } from './modules/analysis/analysis.module';
import { ScannerModule } from './modules/scanner/scanner.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
    }),
    ScheduleModule.forRoot(),
    PrismaModule,
    UpstoxModule,
    InstrumentModule,
    IndicatorModule,
    MarketDataModule,
    AnalysisModule,
    ScannerModule,
  ],
})
export class AppModule {}

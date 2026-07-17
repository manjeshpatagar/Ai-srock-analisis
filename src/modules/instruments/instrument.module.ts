import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { InstrumentController } from './controllers/instrument.controller';
import { InstrumentRepository } from './services/instrument.repository';
import { InstrumentService } from './services/instrument.service';
import { InstrumentSyncService } from './services/instrument-sync.service';

@Module({
  imports: [HttpModule],
  controllers: [InstrumentController],
  providers: [InstrumentRepository, InstrumentService, InstrumentSyncService],
  exports: [InstrumentService, InstrumentSyncService],
})
export class InstrumentModule {}

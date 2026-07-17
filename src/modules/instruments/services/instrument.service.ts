import { Injectable, NotFoundException } from '@nestjs/common';
import { InstrumentQueryDto } from '../dto/instrument-query.dto';
import { InstrumentSearchQueryDto } from '../dto/instrument-search-query.dto';
import { InstrumentRepository } from './instrument.repository';

@Injectable()
export class InstrumentService {
  constructor(private readonly instrumentRepository: InstrumentRepository) {}

  findAll(query: InstrumentQueryDto) {
    return this.instrumentRepository.findMany(query);
  }

  search(query: InstrumentSearchQueryDto) {
    return this.instrumentRepository.search(query);
  }

  async findOne(id: string) {
    const instrument = await this.instrumentRepository.findById(id);

    if (!instrument) {
      throw new NotFoundException('Instrument not found.');
    }

    return instrument;
  }

  findMarketDataInstrumentKeys(limit: number) {
    return this.instrumentRepository.findMarketDataInstrumentKeys(limit);
  }
}

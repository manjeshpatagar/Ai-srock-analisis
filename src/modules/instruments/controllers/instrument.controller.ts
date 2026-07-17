import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { InstrumentQueryDto } from '../dto/instrument-query.dto';
import { InstrumentSearchQueryDto } from '../dto/instrument-search-query.dto';
import { InstrumentEntity } from '../entities/instrument.entity';
import { PaginatedInstrumentsEntity } from '../entities/paginated-instruments.entity';
import { InstrumentService } from '../services/instrument.service';

@ApiTags('Instruments')
@Controller('instruments')
export class InstrumentController {
  constructor(private readonly instrumentService: InstrumentService) {}

  @Get()
  @ApiOperation({ summary: 'List NSE and BSE instruments with pagination and filters.' })
  @ApiOkResponse({ type: PaginatedInstrumentsEntity })
  findAll(@Query() query: InstrumentQueryDto) {
    return this.instrumentService.findAll(query);
  }

  @Get('search')
  @ApiOperation({ summary: 'Search instruments by symbol, company name, ISIN, or instrument key.' })
  @ApiOkResponse({ type: PaginatedInstrumentsEntity })
  search(@Query() query: InstrumentSearchQueryDto) {
    return this.instrumentService.search(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an instrument by database id or Upstox instrument key.' })
  @ApiParam({ name: 'id', description: 'Instrument UUID or Upstox instrument_key.' })
  @ApiOkResponse({ type: InstrumentEntity })
  @ApiNotFoundResponse({ description: 'Instrument not found.' })
  findOne(@Param('id') id: string) {
    return this.instrumentService.findOne(id);
  }
}

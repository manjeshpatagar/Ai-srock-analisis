import { ApiProperty } from '@nestjs/swagger';
import { InstrumentEntity } from './instrument.entity';

export class PaginationMetaEntity {
  @ApiProperty()
  page: number;

  @ApiProperty()
  limit: number;

  @ApiProperty()
  total: number;

  @ApiProperty()
  totalPages: number;
}

export class PaginatedInstrumentsEntity {
  @ApiProperty({ type: [InstrumentEntity] })
  data: InstrumentEntity[];

  @ApiProperty({ type: PaginationMetaEntity })
  meta: PaginationMetaEntity;
}

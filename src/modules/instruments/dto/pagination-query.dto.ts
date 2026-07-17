import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { INSTRUMENT_DEFAULT_LIMIT, INSTRUMENT_DEFAULT_PAGE, INSTRUMENT_MAX_LIMIT } from '../constants/instrument.constants';

export class PaginationQueryDto {
  @ApiPropertyOptional({ default: INSTRUMENT_DEFAULT_PAGE, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = INSTRUMENT_DEFAULT_PAGE;

  @ApiPropertyOptional({ default: INSTRUMENT_DEFAULT_LIMIT, minimum: 1, maximum: INSTRUMENT_MAX_LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(INSTRUMENT_MAX_LIMIT)
  limit = INSTRUMENT_DEFAULT_LIMIT;
}

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from './pagination-query.dto';

export class InstrumentQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: ['NSE', 'BSE'] })
  @IsOptional()
  @IsIn(['NSE', 'BSE'])
  exchange?: 'NSE' | 'BSE';

  @ApiPropertyOptional({ example: 'EQ' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  instrumentType?: string;

  @ApiPropertyOptional({ example: 'RELIANCE' })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  symbol?: string;

  @ApiPropertyOptional({ example: 'INE002A01018' })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  isin?: string;

  @ApiPropertyOptional({ example: '2026-07-01' })
  @IsOptional()
  @IsDateString()
  expiryFrom?: string;

  @ApiPropertyOptional({ example: '2026-07-31' })
  @IsOptional()
  @IsDateString()
  expiryTo?: string;
}

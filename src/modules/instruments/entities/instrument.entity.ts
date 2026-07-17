import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class InstrumentEntity {
  @ApiProperty()
  id: string;

  @ApiProperty()
  instrumentKey: string;

  @ApiProperty({ enum: ['NSE', 'BSE'] })
  exchange: string;

  @ApiProperty()
  symbol: string;

  @ApiPropertyOptional()
  companyName?: string | null;

  @ApiPropertyOptional()
  isin?: string | null;

  @ApiPropertyOptional()
  tickSize?: number | null;

  @ApiPropertyOptional()
  lotSize?: number | null;

  @ApiPropertyOptional()
  expiry?: Date | null;

  @ApiPropertyOptional()
  strike?: number | null;

  @ApiPropertyOptional()
  instrumentType?: string | null;
}

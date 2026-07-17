import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { InstrumentQueryDto } from './instrument-query.dto';

export class InstrumentSearchQueryDto extends InstrumentQueryDto {
  @ApiProperty({ example: 'Reliance' })
  @IsString()
  @MinLength(2)
  @MaxLength(128)
  q: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { MARKET_DATA_DEFAULT_MODE, MARKET_DATA_DEFAULT_USER_ID } from '../constants/market-data.constants';
import { MarketDataMode } from '../interfaces/market-data.interface';

export class MarketDataSubscribeDto {
  @ApiProperty({ example: ['NSE_EQ|INE002A01018'] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(1500)
  @IsString({ each: true })
  @MaxLength(128, { each: true })
  instrumentKeys: string[];

  @ApiPropertyOptional({ enum: ['ltpc', 'full', 'option_greeks', 'full_d30'], default: MARKET_DATA_DEFAULT_MODE })
  @IsOptional()
  @IsIn(['ltpc', 'full', 'option_greeks', 'full_d30'])
  mode: MarketDataMode = MARKET_DATA_DEFAULT_MODE as MarketDataMode;

  @ApiPropertyOptional({ default: MARKET_DATA_DEFAULT_USER_ID })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  userId = MARKET_DATA_DEFAULT_USER_ID;
}

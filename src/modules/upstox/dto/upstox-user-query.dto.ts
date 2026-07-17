import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpstoxUserQueryDto {
  @ApiPropertyOptional({
    description: 'Application user id whose Upstox connection should be used.',
    default: 'default',
  })
  @IsOptional()
  @IsString()
  @MaxLength(128)
  userId?: string;
}

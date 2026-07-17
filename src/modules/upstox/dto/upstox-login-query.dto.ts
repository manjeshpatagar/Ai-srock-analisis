import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpstoxLoginQueryDto {
  @ApiPropertyOptional({
    description: 'Opaque state returned by Upstox on callback. Use it to carry a session or user identifier.',
    example: 'user_123',
  })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  state?: string;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpstoxCallbackQueryDto {
  @ApiProperty({
    description: 'Single-use authorization code returned by Upstox.',
    example: 'mk404x',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  code: string;

  @ApiPropertyOptional({
    description: 'Opaque state originally sent to Upstox login.',
    example: 'user_123',
  })
  @IsOptional()
  @IsString()
  @MaxLength(512)
  state?: string;
}

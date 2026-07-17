import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpstoxConnectionEntity {
  @ApiProperty()
  id: string;

  @ApiProperty()
  userId: string;

  @ApiPropertyOptional()
  tokenType?: string | null;

  @ApiPropertyOptional()
  scope?: string | null;

  @ApiPropertyOptional()
  expiresAt?: Date | null;

  @ApiPropertyOptional()
  revokedAt?: Date | null;

  @ApiProperty()
  lastAuthenticatedAt: Date;
}

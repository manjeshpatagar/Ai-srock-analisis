import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { UpstoxTokenResponse } from '../interfaces/upstox-token.interface';
import { decryptSecret, encryptSecret } from '../utils/token-crypto.util';

@Injectable()
export class UpstoxTokenRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async upsertToken(userId: string, token: UpstoxTokenResponse) {
    const encryptionSecret = this.getEncryptionSecret();
    const expiresAt = token.expires_in ? new Date(Date.now() + token.expires_in * 1000) : null;

    return this.prisma.upstoxConnection.upsert({
      where: { userId },
      create: {
        userId,
        accessToken: encryptSecret(token.access_token, encryptionSecret),
        refreshToken: token.refresh_token ? encryptSecret(token.refresh_token, encryptionSecret) : null,
        tokenType: token.token_type,
        scope: token.scope,
        expiresAt,
        revokedAt: null,
      },
      update: {
        accessToken: encryptSecret(token.access_token, encryptionSecret),
        refreshToken: token.refresh_token ? encryptSecret(token.refresh_token, encryptionSecret) : undefined,
        tokenType: token.token_type,
        scope: token.scope,
        expiresAt,
        revokedAt: null,
        lastAuthenticatedAt: new Date(),
      },
    });
  }

  async getActiveConnection(userId: string) {
    const connection = await this.prisma.upstoxConnection.findUnique({ where: { userId } });

    if (!connection || connection.revokedAt) {
      return null;
    }

    const encryptionSecret = this.getEncryptionSecret();
    return {
      ...connection,
      accessToken: decryptSecret(connection.accessToken, encryptionSecret),
      refreshToken: connection.refreshToken ? decryptSecret(connection.refreshToken, encryptionSecret) : null,
    };
  }

  async updateProfile(userId: string, profile: unknown) {
    return this.prisma.upstoxConnection.update({
      where: { userId },
      data: { profile: profile as object },
    });
  }

  async revoke(userId: string) {
    return this.prisma.upstoxConnection.update({
      where: { userId },
      data: { revokedAt: new Date() },
    });
  }

  private getEncryptionSecret(): string {
    return (
      this.configService.get<string>('TOKEN_ENCRYPTION_KEY') ??
      this.configService.getOrThrow<string>('UPSTOX_API_SECRET')
    );
  }
}

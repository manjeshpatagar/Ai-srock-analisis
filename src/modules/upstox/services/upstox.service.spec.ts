import { ConfigService } from '@nestjs/config';
import { BadGatewayException } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { UpstoxService } from './upstox.service';
import { UpstoxTokenRepository } from './upstox-token.repository';

describe('UpstoxService', () => {
  const configService = {
    get: jest.fn((key: string, fallback?: string) => {
      const values: Record<string, string> = {
        UPSTOX_BASE_URL: 'https://api.upstox.com',
      };
      return values[key] ?? fallback;
    }),
    getOrThrow: jest.fn((key: string) => {
      const values: Record<string, string> = {
        UPSTOX_API_KEY: 'api-key',
        UPSTOX_API_SECRET: 'api-secret',
        UPSTOX_REDIRECT_URI: 'http://localhost:3000/api/upstox/callback',
      };
      return values[key];
    }),
  } as unknown as ConfigService;

  const httpService = {
    request: jest.fn(),
  };

  const tokenRepository = {
    upsertToken: jest.fn(),
    getActiveConnection: jest.fn(),
    updateProfile: jest.fn(),
    revoke: jest.fn(),
  } as unknown as jest.Mocked<UpstoxTokenRepository>;

  let service: UpstoxService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UpstoxService(configService, httpService as never, tokenRepository);
  });

  it('builds the Upstox login URL', () => {
    const url = new URL(service.login('user_123'));

    expect(url.origin).toBe('https://api.upstox.com');
    expect(url.pathname).toBe('/v2/login/authorization/dialog');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe('api-key');
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:3000/api/upstox/callback');
    expect(url.searchParams.get('state')).toBe('user_123');
  });

  it('exchanges code and stores token without leaking access token', async () => {
    httpService.request.mockReturnValueOnce(
      of({
        data: {
          access_token: 'access-token',
          token_type: 'Bearer',
          expires_in: 3600,
        },
      }),
    );
    tokenRepository.upsertToken.mockResolvedValueOnce({
      id: 'conn_1',
      userId: 'user_123',
      accessToken: 'encrypted',
      refreshToken: null,
      tokenType: 'Bearer',
      scope: null,
      expiresAt: new Date('2026-01-01T00:00:00.000Z'),
      profile: null,
      revokedAt: null,
      lastAuthenticatedAt: new Date('2026-01-01T00:00:00.000Z'),
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    const result = await service.exchangeCode('auth-code', 'user_123');

    expect(tokenRepository.upsertToken).toHaveBeenCalledWith(
      'user_123',
      expect.objectContaining({ access_token: 'access-token' }),
    );
    expect(JSON.stringify(result)).not.toContain('access-token');
  });

  it('maps Upstox rate limits to 429 after retries are exhausted', async () => {
    httpService.request.mockReturnValue(
      throwError(() => ({
        response: {
          status: 429,
          data: { message: 'rate limited' },
        },
        message: 'rate limited',
      })),
    );

    await expect(service.exchangeCode('auth-code')).rejects.toMatchObject({
      status: 429,
    });
    expect(httpService.request).toHaveBeenCalledTimes(3);
  });

  it('maps Upstox 500 responses to bad gateway', async () => {
    httpService.request.mockReturnValue(
      throwError(() => ({
        response: {
          status: 500,
          data: { message: 'server error' },
        },
      })),
    );

    await expect(service.exchangeCode('auth-code')).rejects.toBeInstanceOf(BadGatewayException);
  });
});

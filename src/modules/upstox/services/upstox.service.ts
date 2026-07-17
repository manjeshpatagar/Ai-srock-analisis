import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { AxiosError, AxiosRequestConfig } from 'axios';
import { firstValueFrom } from 'rxjs';
import {
  UPSTOX_DEFAULT_BASE_URL,
  UPSTOX_DEFAULT_USER_ID,
  UPSTOX_MAX_RETRIES,
  UPSTOX_PROFILE_PATH,
  UPSTOX_REQUEST_TIMEOUT_MS,
  UPSTOX_TOKEN_PATH,
} from '../constants/upstox.constants';
import { UpstoxConfig } from '../interfaces/upstox-config.interface';
import { UpstoxProfileResponse } from '../interfaces/upstox-profile.interface';
import { UpstoxTokenResponse } from '../interfaces/upstox-token.interface';
import { buildUpstoxLoginUrl } from '../utils/upstox-url.util';
import { UpstoxTokenRepository } from './upstox-token.repository';

@Injectable()
export class UpstoxService {
  private readonly logger = new Logger(UpstoxService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly tokenRepository: UpstoxTokenRepository,
  ) {}

  login(state?: string): string {
    return buildUpstoxLoginUrl(this.getConfig(), state);
  }

  async exchangeCode(code: string, state?: string) {
    const config = this.getConfig();
    const params = new URLSearchParams({
      code,
      client_id: config.apiKey,
      client_secret: config.apiSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
    });

    const token = await this.postToken(params);
    const userId = this.resolveUserId(state);
    const connection = await this.tokenRepository.upsertToken(userId, token);

    this.logger.log(`Upstox token stored for userId=${userId}`);
    return {
      success: true,
      message: 'Upstox authentication completed successfully.',
      connection: this.toSafeConnection(connection),
    };
  }

  async refreshToken(userId = UPSTOX_DEFAULT_USER_ID) {
    const config = this.getConfig();
    const connection = await this.tokenRepository.getActiveConnection(userId);

    if (!connection?.refreshToken) {
      throw new BadRequestException('No refresh token is available for this Upstox connection.');
    }

    const params = new URLSearchParams({
      refresh_token: connection.refreshToken,
      client_id: config.apiKey,
      client_secret: config.apiSecret,
      grant_type: 'refresh_token',
    });

    const token = await this.postToken(params);
    const updated = await this.tokenRepository.upsertToken(userId, token);

    this.logger.log(`Upstox token refreshed for userId=${userId}`);
    return this.toSafeConnection(updated);
  }

  async getProfile(userId = UPSTOX_DEFAULT_USER_ID): Promise<UpstoxProfileResponse> {
    const connection = await this.tokenRepository.getActiveConnection(userId);

    if (!connection) {
      throw new UnauthorizedException('Upstox account is not connected.');
    }

    const config = this.getConfig();
    const response = await this.requestWithRetry<UpstoxProfileResponse>({
      method: 'GET',
      url: new URL(UPSTOX_PROFILE_PATH, config.baseUrl).toString(),
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${connection.accessToken}`,
      },
    });

    await this.tokenRepository.updateProfile(userId, response);
    return response;
  }

  async logout(userId = UPSTOX_DEFAULT_USER_ID) {
    await this.tokenRepository.revoke(userId);
    this.logger.log(`Upstox connection revoked for userId=${userId}`);

    return {
      success: true,
      message: 'Upstox connection revoked locally.',
    };
  }

  private async postToken(params: URLSearchParams): Promise<UpstoxTokenResponse> {
    const config = this.getConfig();
    return this.requestWithRetry<UpstoxTokenResponse>({
      method: 'POST',
      url: new URL(UPSTOX_TOKEN_PATH, config.baseUrl).toString(),
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      data: params.toString(),
    });
  }

  private async requestWithRetry<T>(requestConfig: AxiosRequestConfig): Promise<T> {
    let lastError: unknown;

    for (let attempt = 0; attempt <= UPSTOX_MAX_RETRIES; attempt += 1) {
      try {
        const response = await firstValueFrom(
          this.httpService.request<T>({
            timeout: UPSTOX_REQUEST_TIMEOUT_MS,
            ...requestConfig,
          }),
        );
        return response.data;
      } catch (error) {
        lastError = error;
        const status = this.getAxiosStatus(error);
        const shouldRetry = this.shouldRetry(error, status);

        this.logger.warn(
          `Upstox request failed attempt=${attempt + 1} status=${status ?? 'timeout'} retry=${shouldRetry}`,
        );

        if (!shouldRetry || attempt === UPSTOX_MAX_RETRIES) {
          throw this.mapUpstoxError(error);
        }

        await this.delay(250 * 2 ** attempt);
      }
    }

    throw this.mapUpstoxError(lastError);
  }

  private shouldRetry(error: unknown, status?: number): boolean {
    const axiosError = error as AxiosError;
    return axiosError.code === 'ECONNABORTED' || status === 429 || !status || status >= 500;
  }

  private mapUpstoxError(error: unknown) {
    const axiosError = error as AxiosError<{ message?: string; errors?: unknown }>;
    const status = axiosError.response?.status;
    const message = axiosError.response?.data?.message ?? axiosError.message ?? 'Upstox request failed.';

    if (axiosError.code === 'ECONNABORTED') {
      return new ServiceUnavailableException('Upstox request timed out.');
    }

    switch (status) {
      case 401:
        return new UnauthorizedException(message);
      case 403:
        return new ForbiddenException(message);
      case 429:
        return new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
      case 500:
        return new BadGatewayException('Upstox returned an internal server error.');
      default:
        return status && status >= 500
          ? new BadGatewayException(message)
          : new BadRequestException(message);
    }
  }

  private getAxiosStatus(error: unknown): number | undefined {
    return (error as AxiosError).response?.status;
  }

  private getConfig(): UpstoxConfig {
    return {
      apiKey: this.configService.getOrThrow<string>('UPSTOX_API_KEY'),
      apiSecret: this.configService.getOrThrow<string>('UPSTOX_API_SECRET'),
      redirectUri: this.configService.getOrThrow<string>('UPSTOX_REDIRECT_URI'),
      baseUrl: this.configService.get<string>('UPSTOX_BASE_URL', UPSTOX_DEFAULT_BASE_URL),
    };
  }

  private resolveUserId(state?: string): string {
    return state?.trim() || UPSTOX_DEFAULT_USER_ID;
  }

  private toSafeConnection(connection: {
    id: string;
    userId: string;
    tokenType?: string | null;
    scope?: string | null;
    expiresAt?: Date | null;
    revokedAt?: Date | null;
    lastAuthenticatedAt: Date;
  }) {
    return {
      id: connection.id,
      userId: connection.userId,
      tokenType: connection.tokenType,
      scope: connection.scope,
      expiresAt: connection.expiresAt,
      revokedAt: connection.revokedAt,
      lastAuthenticatedAt: connection.lastAuthenticatedAt,
    };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  }
}

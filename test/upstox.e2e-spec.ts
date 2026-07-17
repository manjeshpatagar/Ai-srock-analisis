import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { UpstoxController } from '../src/modules/upstox/controllers/upstox.controller';
import { UpstoxService } from '../src/modules/upstox/services/upstox.service';

describe('Upstox OAuth endpoints (e2e)', () => {
  let app: INestApplication;

  const upstoxService = {
    login: jest.fn(() => 'https://api.upstox.com/v2/login/authorization/dialog?response_type=code'),
    exchangeCode: jest.fn(() => Promise.resolve({ success: true })),
    refreshToken: jest.fn(),
    getProfile: jest.fn(),
    logout: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [UpstoxController],
      providers: [{ provide: UpstoxService, useValue: upstoxService }],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/upstox/login redirects to Upstox', async () => {
    await request(app.getHttpServer())
      .get('/api/upstox/login?state=user_123')
      .expect(302)
      .expect('Location', 'https://api.upstox.com/v2/login/authorization/dialog?response_type=code');
  });

  it('/api/upstox/callback validates code and returns success', async () => {
    await request(app.getHttpServer())
      .get('/api/upstox/callback?code=auth-code&state=user_123')
      .expect(200)
      .expect({ success: true });
  });

  it('/api/upstox/callback rejects missing code', async () => {
    await request(app.getHttpServer()).get('/api/upstox/callback').expect(400);
  });
});

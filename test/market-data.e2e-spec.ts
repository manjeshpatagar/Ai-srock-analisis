import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { MarketDataController } from '../src/modules/market-data/controllers/market-data.controller';
import { MarketDataService } from '../src/modules/market-data/services/market-data.service';

describe('Market data endpoints (e2e)', () => {
  let app: INestApplication;

  const marketDataService = {
    subscribe: jest.fn(() => Promise.resolve({ connected: true })),
    unsubscribe: jest.fn(() => ({ connected: true })),
    connect: jest.fn(() => Promise.resolve({ connected: true })),
    disconnect: jest.fn(() => ({ connected: false })),
    getStatus: jest.fn(() => ({ connected: false, subscriptions: [] })),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [MarketDataController],
      providers: [{ provide: MarketDataService, useValue: marketDataService }],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/market-data/status returns socket status', async () => {
    await request(app.getHttpServer()).get('/api/market-data/status').expect(200).expect({
      connected: false,
      subscriptions: [],
    });
  });

  it('/api/market-data/subscribe validates and subscribes', async () => {
    await request(app.getHttpServer())
      .post('/api/market-data/subscribe')
      .send({ instrumentKeys: ['NSE_EQ|INE002A01018'], mode: 'full' })
      .expect(201)
      .expect({ connected: true });
  });

  it('/api/market-data/subscribe rejects an empty subscription', async () => {
    await request(app.getHttpServer())
      .post('/api/market-data/subscribe')
      .send({ instrumentKeys: [] })
      .expect(400);
  });
});

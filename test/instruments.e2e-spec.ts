import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { InstrumentController } from '../src/modules/instruments/controllers/instrument.controller';
import { InstrumentService } from '../src/modules/instruments/services/instrument.service';

describe('Instrument endpoints (e2e)', () => {
  let app: INestApplication;

  const instrument = {
    id: 'instrument_1',
    instrumentKey: 'NSE_EQ|INE002A01018',
    exchange: 'NSE',
    symbol: 'RELIANCE',
    companyName: 'RELIANCE INDUSTRIES LTD',
    isin: 'INE002A01018',
    tickSize: 5,
    lotSize: 1,
    expiry: null,
    strike: null,
    instrumentType: 'EQ',
  };

  const instrumentService = {
    findAll: jest.fn(() => ({
      data: [instrument],
      meta: { page: 1, limit: 25, total: 1, totalPages: 1 },
    })),
    search: jest.fn(() => ({
      data: [instrument],
      meta: { page: 1, limit: 25, total: 1, totalPages: 1 },
    })),
    findOne: jest.fn(() => instrument),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [InstrumentController],
      providers: [{ provide: InstrumentService, useValue: instrumentService }],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/api/instruments lists instruments', async () => {
    await request(app.getHttpServer())
      .get('/api/instruments?exchange=NSE&page=1&limit=25')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data[0].symbol).toBe('RELIANCE');
        expect(body.meta.total).toBe(1);
      });
  });

  it('/api/instruments/search searches instruments', async () => {
    await request(app.getHttpServer())
      .get('/api/instruments/search?q=reliance')
      .expect(200)
      .expect(({ body }) => {
        expect(body.data[0].instrumentKey).toBe('NSE_EQ|INE002A01018');
      });
  });

  it('/api/instruments/:id returns one instrument', async () => {
    await request(app.getHttpServer())
      .get('/api/instruments/instrument_1')
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe('instrument_1');
      });
  });
});

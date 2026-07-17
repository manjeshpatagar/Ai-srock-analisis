import { Test } from '@nestjs/testing';
import { MarketDataController } from './market-data.controller';
import { MarketDataService } from '../services/market-data.service';

describe('MarketDataController', () => {
  const marketDataService = {
    subscribe: jest.fn(),
    unsubscribe: jest.fn(),
    connect: jest.fn(),
    disconnect: jest.fn(),
    getStatus: jest.fn(),
  };

  let controller: MarketDataController;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      controllers: [MarketDataController],
      providers: [{ provide: MarketDataService, useValue: marketDataService }],
    }).compile();

    controller = moduleRef.get(MarketDataController);
  });

  it('subscribes to market data', async () => {
    marketDataService.subscribe.mockResolvedValueOnce({ connected: true });

    await expect(
      controller.subscribe({
        userId: 'default',
        mode: 'full',
        instrumentKeys: ['NSE_EQ|INE002A01018'],
      }),
    ).resolves.toEqual({ connected: true });
  });

  it('returns status for a user', () => {
    marketDataService.getStatus.mockReturnValueOnce({ connected: false });

    expect(controller.status('default')).toEqual({ connected: false });
    expect(marketDataService.getStatus).toHaveBeenCalledWith('default');
  });
});

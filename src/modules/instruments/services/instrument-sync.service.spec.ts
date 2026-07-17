import { gzipSync } from 'zlib';
import { of } from 'rxjs';
import { InstrumentSyncService } from './instrument-sync.service';
import { InstrumentRepository } from './instrument.repository';

describe('InstrumentSyncService', () => {
  const httpService = {
    request: jest.fn(),
  };

  const repository = {
    createSyncRun: jest.fn(),
    finishSyncRun: jest.fn(),
    failSyncRun: jest.fn(),
    upsertMany: jest.fn(),
  } as unknown as jest.Mocked<InstrumentRepository>;

  let service: InstrumentSyncService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new InstrumentSyncService(httpService as never, repository);
    repository.createSyncRun.mockResolvedValue({ id: 'sync_1' } as never);
    repository.finishSyncRun.mockResolvedValue({ id: 'sync_1' } as never);
    repository.upsertMany.mockImplementation(async (items) => items.length);
  });

  it('downloads NSE and BSE gzip feeds and upserts normalized instruments', async () => {
    const nsePayload = gzipSync(
      JSON.stringify([
        {
          instrument_key: 'NSE_EQ|INE002A01018',
          exchange: 'NSE',
          trading_symbol: 'RELIANCE',
          name: 'RELIANCE INDUSTRIES LTD',
          instrument_type: 'EQ',
        },
      ]),
    );
    const bsePayload = gzipSync(
      JSON.stringify([
        {
          instrument_key: 'BSE_EQ|INE002A01018',
          exchange: 'BSE',
          trading_symbol: 'RELIANCE',
          name: 'RELIANCE INDUSTRIES LTD',
          instrument_type: 'EQ',
        },
      ]),
    );

    httpService.request
      .mockReturnValueOnce(of({ data: nsePayload }))
      .mockReturnValueOnce(of({ data: bsePayload }));

    await expect(service.syncAll()).resolves.toEqual({
      totalFetched: 2,
      totalUpserted: 2,
      exchanges: ['NSE', 'BSE'],
    });

    expect(repository.upsertMany).toHaveBeenCalledTimes(2);
    expect(repository.finishSyncRun).toHaveBeenCalledWith('sync_1', 2, 2);
  });
});

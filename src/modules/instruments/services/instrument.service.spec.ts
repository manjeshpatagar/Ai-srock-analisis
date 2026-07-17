import { NotFoundException } from '@nestjs/common';
import { InstrumentService } from './instrument.service';
import { InstrumentRepository } from './instrument.repository';

describe('InstrumentService', () => {
  const repository = {
    findMany: jest.fn(),
    search: jest.fn(),
    findById: jest.fn(),
  } as unknown as jest.Mocked<InstrumentRepository>;

  let service: InstrumentService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new InstrumentService(repository);
  });

  it('returns paginated instruments', async () => {
    repository.findMany.mockResolvedValueOnce({
      data: [],
      meta: { page: 1, limit: 25, total: 0, totalPages: 0 },
    });

    await expect(service.findAll({ page: 1, limit: 25 })).resolves.toEqual({
      data: [],
      meta: { page: 1, limit: 25, total: 0, totalPages: 0 },
    });
  });

  it('throws not found when an instrument does not exist', async () => {
    repository.findById.mockResolvedValueOnce(null);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});

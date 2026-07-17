import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../common/prisma/prisma.service';
import { InstrumentQueryDto } from '../dto/instrument-query.dto';
import { InstrumentSearchQueryDto } from '../dto/instrument-search-query.dto';

@Injectable()
export class InstrumentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(query: InstrumentQueryDto) {
    const where = this.buildWhere(query);
    const { page, limit } = query;
    const skip = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.instrument.findMany({
        where,
        orderBy: [{ exchange: 'asc' }, { symbol: 'asc' }],
        skip,
        take: limit,
      }),
      this.prisma.instrument.count({ where }),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async search(query: InstrumentSearchQueryDto) {
    return this.findMany({
      ...this.withoutSearchKey(query),
    } as InstrumentQueryDto & { search?: string });
  }

  async findById(id: string) {
    return this.prisma.instrument.findFirst({
      where: {
        OR: [{ id }, { instrumentKey: id }],
      },
    });
  }

  async findMarketDataInstrumentKeys(limit: number): Promise<string[]> {
    const instruments = await this.prisma.instrument.findMany({
      where: {
        exchange: 'NSE',
        instrumentKey: { startsWith: 'NSE_EQ|' },
      },
      orderBy: { instrumentKey: 'asc' },
      take: limit,
      select: { instrumentKey: true },
    });

    return instruments.map(({ instrumentKey }) => instrumentKey);
  }

  async upsertMany(instruments: Prisma.InstrumentCreateInput[]) {
    const operations = instruments.map((instrument) =>
      this.prisma.instrument.upsert({
        where: { instrumentKey: instrument.instrumentKey },
        create: instrument,
        update: {
          exchange: instrument.exchange,
          symbol: instrument.symbol,
          companyName: instrument.companyName,
          isin: instrument.isin,
          tickSize: instrument.tickSize,
          lotSize: instrument.lotSize,
          expiry: instrument.expiry,
          strike: instrument.strike,
          instrumentType: instrument.instrumentType,
          segment: instrument.segment,
          raw: instrument.raw,
          syncedAt: new Date(),
        },
      }),
    );

    await this.prisma.$transaction(operations);
    return instruments.length;
  }

  async createSyncRun(exchanges: string[]) {
    return this.prisma.instrumentSyncRun.create({
      data: {
        status: 'RUNNING',
        exchanges,
      },
    });
  }

  async finishSyncRun(id: string, totalFetched: number, totalUpserted: number) {
    return this.prisma.instrumentSyncRun.update({
      where: { id },
      data: {
        status: 'SUCCESS',
        totalFetched,
        totalUpserted,
        finishedAt: new Date(),
      },
    });
  }

  async failSyncRun(id: string, error: string, totalFetched: number, totalUpserted: number) {
    return this.prisma.instrumentSyncRun.update({
      where: { id },
      data: {
        status: 'FAILED',
        error,
        totalFetched,
        totalUpserted,
        finishedAt: new Date(),
      },
    });
  }

  private buildWhere(query: InstrumentQueryDto & { search?: string }): Prisma.InstrumentWhereInput {
    const where: Prisma.InstrumentWhereInput = {};

    if (query.exchange) {
      where.exchange = query.exchange;
    }

    if (query.instrumentType) {
      where.instrumentType = { equals: query.instrumentType, mode: 'insensitive' };
    }

    if (query.symbol) {
      where.symbol = { contains: query.symbol, mode: 'insensitive' };
    }

    if (query.isin) {
      where.isin = { equals: query.isin, mode: 'insensitive' };
    }

    if (query.expiryFrom || query.expiryTo) {
      where.expiry = {
        gte: query.expiryFrom ? new Date(query.expiryFrom) : undefined,
        lte: query.expiryTo ? new Date(query.expiryTo) : undefined,
      };
    }

    const search = query.search?.trim();
    if (search) {
      where.OR = [
        { symbol: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } },
        { isin: { contains: search, mode: 'insensitive' } },
        { instrumentKey: { contains: search, mode: 'insensitive' } },
      ];
    }

    return where;
  }

  private withoutSearchKey(query: InstrumentSearchQueryDto) {
    const { q: search, ...rest } = query;
    return {
      ...rest,
      search,
    };
  }
}

import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { Types } from 'mongoose';
import { SearchService } from './search.service.js';

describe('SearchService', () => {
  const accountId = new Types.ObjectId();
  const siteId = new Types.ObjectId();
  const latestSnapshotId = new Types.ObjectId();

  function createService(options?: {
    accountFound?: boolean;
    sites?: Array<{ lastSnapshotId?: Types.ObjectId }>;
    docs?: Array<Record<string, unknown>>;
  }) {
    const findCalls: Array<Record<string, unknown>> = [];

    const accountsService = {
      findByApiKey: async (key: string) =>
        options?.accountFound === false || key !== 'valid-api-key'
          ? null
          : { _id: accountId, apiKey: key },
    };

    const siteModel = {
      find: () => ({
        select: () => ({
          exec: async () =>
            options?.sites ?? [{ lastSnapshotId: latestSnapshotId }],
        }),
      }),
    };

    const documentModel = {
      find: (query: Record<string, unknown>) => {
        findCalls.push(query);
        return {
          sort: () => ({
            exec: async () => options?.docs ?? [],
          }),
        };
      },
    };

    return {
      service: new SearchService(
        accountsService as any,
        siteModel as any,
        documentModel as any,
      ),
      findCalls,
    };
  }

  it('rejects missing or invalid API key with 401', async () => {
    const { service } = createService();
    await expect(service.search(undefined, 'test')).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(service.search('wrong-key', 'test')).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects missing q or invalid siteId with 400', async () => {
    const { service } = createService();
    await expect(service.search('valid-api-key', '   ')).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.search('valid-api-key', 'books', 'not-an-object-id'),
    ).rejects.toThrow(BadRequestException);
  });

  it('returns empty list when account sites have no snapshots yet', async () => {
    const { service, findCalls } = createService({ sites: [] });
    const result = await service.search('valid-api-key', 'books');
    expect(result).toEqual([]);
    expect(findCalls).toHaveLength(0);
  });

  it('queries $text scoped to latestSnapshotIds of the account', async () => {
    const sampleDoc = {
      _id: new Types.ObjectId(),
      name: 'Book Title',
      url: 'https://books.toscrape.com/1',
    };
    const { service, findCalls } = createService({ docs: [sampleDoc] });

    const result = await service.search(
      'valid-api-key',
      'book title',
      siteId.toString(),
    );

    expect(result).toEqual([sampleDoc]);
    expect(findCalls).toHaveLength(1);
    expect(findCalls[0]).toEqual({
      accountId,
      snapshotId: { $in: [latestSnapshotId] },
      $text: { $search: 'book title' },
    });
  });
});

import { createServer, Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Types } from 'mongoose';
import { CrawlerService } from './crawler.service.js';
import { parseFrequencyToMs, runExtractorSnippet } from './snippet-runner.js';
import * as cheerio from 'cheerio';

const DEFAULT_EXTRACTOR = `
function extract(request, response) {
  const $ = response.body;
  return [{
    name: $('title').text(),
    url: request.url,
    description: $('meta[name="description"]').attr('content') || $('p').first().text(),
    category: $('meta[name="category"]').attr('content')
  }];
}
`;

describe('CrawlerService & snippet-runner', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const pages: Record<string, string> = {
      '/': `<html><head><title>Home</title><meta name="description" content="Home desc"></head>
        <body><a href="/page1">Page 1</a><a href="/page2">Page 2</a><a href="https://external.example.com/out">External</a></body></html>`,
      '/page1': `<html><head><title>Page 1</title><meta name="category" content="guides"></head>
        <body><p>Content of page 1</p><a href="/page3">Page 3</a></body></html>`,
      '/page2': `<html><head><title>Page 2</title></head>
        <body><p>Content of page 2</p><a href="/page4">Page 4</a></body></html>`,
      '/page3': `<html><head><title>Page 3</title></head><body><p>Deep page 3</p></body></html>`,
      '/page4': `<html><head><title>Page 4</title></head><body><p>Deep page 4</p></body></html>`,
    };

    server = createServer((req, res) => {
      const html = pages[req.url ?? '/'];
      if (!html) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    });
    await new Promise<void>((resolve) => server.listen(0, resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(() => {
    server.close();
  });

  function createHarness(maxDepth: number) {
    const siteId = new Types.ObjectId();
    const accountId = new Types.ObjectId();
    const snapshotId = new Types.ObjectId();
    const savedDocs: Array<Record<string, unknown>> = [];
    let finalSnapshotUpdate: Record<string, unknown> | undefined;
    let lastSnapshotRecorded: string | undefined;

    const sitesService = {
      findOne: async () => ({
        _id: siteId,
        accountId,
        name: 'Test Site',
        url: baseUrl,
        maxDepth,
        frequency: 'Cada 24 horas',
        extractorSnippet: DEFAULT_EXTRACTOR,
      }),
      setLastSnapshot: async (_sid: string, snapId: string) => {
        lastSnapshotRecorded = snapId;
      },
    };

    const documentsService = {
      createMany: async (
        _snapId: Types.ObjectId,
        _sId: Types.ObjectId,
        _accId: Types.ObjectId,
        items: Array<Record<string, unknown>>,
      ) => {
        savedDocs.push(...items);
        return items;
      },
    };

    class MockSnapshotModel {
      _id = snapshotId;
      constructor(public data: Record<string, unknown>) {}
      async save() {
        return { _id: snapshotId, ...this.data };
      }
      static findByIdAndUpdate(_id: unknown, update: Record<string, unknown>) {
        finalSnapshotUpdate = update;
        return {
          exec: async () => ({ _id: snapshotId, ...update }),
        };
      }
    }

    const service = new CrawlerService(
      sitesService as any,
      documentsService as any,
      MockSnapshotModel as any,
    );

    return {
      service,
      siteId: siteId.toString(),
      snapshotId: snapshotId.toString(),
      savedDocs,
      getFinalUpdate: () => finalSnapshotUpdate,
      getLastSnapshot: () => lastSnapshotRecorded,
    };
  }

  it('respects maxDepth = 2 (visits home, page1, page2; skips page3, page4 and external)', async () => {
    const h = createHarness(2);
    await h.service.crawlSite(h.siteId);

    const names = h.savedDocs
      .map((d) => String(d.name))
      .sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(['Home', 'Page 1', 'Page 2']);
    expect(h.getFinalUpdate()?.status).toBe('completed');
    expect(h.getFinalUpdate()?.pagesVisited).toBe(3);
    expect(h.getLastSnapshot()).toBe(h.snapshotId);
    const page1 = h.savedDocs.find((d) => d.name === 'Page 1');
    expect(page1?.extra).toEqual({ category: 'guides' });
  });

  it('respects maxDepth = 3 (visits home + level 2 + level 3 = 5 pages)', async () => {
    const h = createHarness(3);
    await h.service.crawlSite(h.siteId);

    const names = h.savedDocs
      .map((d) => String(d.name))
      .sort((a, b) => a.localeCompare(b));
    expect(names).toEqual(['Home', 'Page 1', 'Page 2', 'Page 3', 'Page 4']);
    expect(h.getFinalUpdate()?.pagesVisited).toBe(5);
  });

  it('aborts runaway extractor snippets via vm timeout', () => {
    const $ = cheerio.load('<html><title>X</title></html>');
    expect(() =>
      runExtractorSnippet(
        'function extract() { while (true) {} }',
        { url: 'http://example.com', baseUrl: 'http://example.com' },
        { body: $, html: '<html><title>X</title></html>', status: 200 },
        50,
      ),
    ).toThrow(/Script execution timed out/i);
  });

  it('parses configured frequency strings accurately', () => {
    expect(parseFrequencyToMs('Cada 1 hora')).toBe(3_600_000);
    expect(parseFrequencyToMs('Cada 6 horas')).toBe(21_600_000);
    expect(parseFrequencyToMs('Cada 24 horas')).toBe(86_400_000);
    expect(parseFrequencyToMs('Semanal')).toBe(604_800_000);
  });
});

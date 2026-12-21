import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as cheerio from 'cheerio';
import { Model } from 'mongoose';
import { SitesService } from '../sites/sites.service.js';
import {
  CrawlErrorEntry,
  Snapshot,
  SnapshotDocument,
  SnapshotStatus,
} from '../snapshots/schemas/snapshot.schema.js';
import { DocumentsService } from '../documents/documents.service.js';
import {
  normalizeLink,
  resolveDefaultSameOriginLinks,
  runExtractorSnippet,
  runPageResolverSnippet,
} from './snippet-runner.js';

export const CRAWLER_MAX_PAGES = Number(process.env.CRAWLER_MAX_PAGES) || 50;
export const CRAWLER_HTTP_TIMEOUT_MS = 10_000;
export const CRAWLER_SNIPPET_TIMEOUT_MS = 2_000;

@Injectable()
export class CrawlerService {
  private readonly logger = new Logger(CrawlerService.name);
  private readonly runningSites = new Set<string>();

  constructor(
    private readonly sitesService: SitesService,
    private readonly documentsService: DocumentsService,
    @InjectModel(Snapshot.name)
    private readonly snapshotModel: Model<SnapshotDocument>,
  ) {}

  isSiteCrawling(siteId: string): boolean {
    return this.runningSites.has(siteId);
  }

  async startCrawl(siteId: string): Promise<SnapshotDocument> {
    if (this.runningSites.has(siteId)) {
      throw new ConflictException(
        `A crawl is already in progress for site "${siteId}"`,
      );
    }

    const site = await this.sitesService.findOne(siteId);
    this.runningSites.add(siteId);

    const startedAt = new Date();
    const snapshot = await new this.snapshotModel({
      siteId: site._id,
      accountId: site.accountId,
      status: 'running',
      startedAt,
      pagesVisited: 0,
      documentsCount: 0,
      errorsCount: 0,
      crawlErrors: [],
    }).save();

    void this.executeCrawl(site, snapshot).catch((err: unknown) => {
      this.logger.error(
        `Unhandled background crawl error for site ${siteId}: ${err instanceof Error ? err.message : String(err)}`,
      );
    });

    return snapshot;
  }

  async crawlSite(siteId: string): Promise<SnapshotDocument> {
    if (this.runningSites.has(siteId)) {
      throw new ConflictException(
        `A crawl is already in progress for site "${siteId}"`,
      );
    }

    const site = await this.sitesService.findOne(siteId);
    this.runningSites.add(siteId);

    const startedAt = new Date();
    const snapshot = await new this.snapshotModel({
      siteId: site._id,
      accountId: site.accountId,
      status: 'running',
      startedAt,
      pagesVisited: 0,
      documentsCount: 0,
      errorsCount: 0,
      crawlErrors: [],
    }).save();

    return this.executeCrawl(site, snapshot);
  }

  private async executeCrawl(
    site: Awaited<ReturnType<SitesService['findOne']>>,
    snapshot: SnapshotDocument,
  ): Promise<SnapshotDocument> {
    const siteId = site._id.toString();
    const crawlErrors: CrawlErrorEntry[] = [];
    const extractedBatch: Array<{
      name: string;
      url: string;
      description: string;
      content: string;
      httpStatus: number;
      extra?: Record<string, unknown>;
      crawledAt: Date;
    }> = [];
    let pagesVisited = 0;

    try {
      const startUrl = normalizeLink(site.url, site.url);
      if (!startUrl) {
        throw new Error(`Invalid base URL: ${site.url}`);
      }
      const baseOrigin = new URL(startUrl).origin;
      const maxDepth = Math.max(1, site.maxDepth ?? 2);

      const visited = new Set<string>([startUrl]);
      const queue: Array<{ url: string; depth: number }> = [
        { url: startUrl, depth: 1 },
      ];

      while (queue.length > 0 && pagesVisited < CRAWLER_MAX_PAGES) {
        const current = queue.shift();
        if (!current) break;

        try {
          const response = await fetch(current.url, {
            signal: AbortSignal.timeout(CRAWLER_HTTP_TIMEOUT_MS),
            headers: {
              'User-Agent': 'SearchSvcCrawler/1.0',
              Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
            },
            redirect: 'follow',
          });

          const httpStatus = response.status;
          const contentType = response.headers.get('content-type') ?? '';
          if (!response.ok) {
            crawlErrors.push({
              url: current.url,
              message: `HTTP ${httpStatus} ${response.statusText}`,
            });
            continue;
          }

          if (
            contentType &&
            !contentType.includes('text/html') &&
            !contentType.includes('application/xhtml+xml')
          ) {
            continue;
          }

          const html = await response.text();
          const $ = cheerio.load(html);
          pagesVisited += 1;

          const reqCtx = { url: current.url, baseUrl: baseOrigin };
          const resCtx = { body: $, html, status: httpStatus };

          try {
            const items = runExtractorSnippet(
              site.extractorSnippet,
              reqCtx,
              resCtx,
              CRAWLER_SNIPPET_TIMEOUT_MS,
            );
            const now = new Date();
            for (const item of items) {
              extractedBatch.push({
                ...item,
                httpStatus,
                crawledAt: now,
              });
            }
          } catch (extractErr: unknown) {
            crawlErrors.push({
              url: current.url,
              message: `Extractor error: ${extractErr instanceof Error ? extractErr.message : String(extractErr)}`,
            });
          }

          if (current.depth < maxDepth) {
            let discoveredLinks: string[] = [];
            if (site.pageResolverSnippet?.trim()) {
              try {
                const rawLinks = runPageResolverSnippet(
                  site.pageResolverSnippet,
                  reqCtx,
                  resCtx,
                  CRAWLER_SNIPPET_TIMEOUT_MS,
                );
                discoveredLinks = rawLinks
                  .map((raw) => normalizeLink(raw, current.url))
                  .filter((link): link is string => link !== null);
              } catch (resolverErr: unknown) {
                crawlErrors.push({
                  url: current.url,
                  message: `Page resolver error: ${resolverErr instanceof Error ? resolverErr.message : String(resolverErr)}`,
                });
              }
            } else {
              discoveredLinks = resolveDefaultSameOriginLinks(
                $,
                current.url,
                baseOrigin,
              );
            }

            for (const link of discoveredLinks) {
              if (!visited.has(link) && visited.size < CRAWLER_MAX_PAGES * 2) {
                visited.add(link);
                queue.push({ url: link, depth: current.depth + 1 });
              }
            }
          }
        } catch (fetchErr: unknown) {
          crawlErrors.push({
            url: current.url,
            message:
              fetchErr instanceof Error ? fetchErr.message : String(fetchErr),
          });
        }
      }

      if (extractedBatch.length > 0) {
        await this.documentsService.createMany(
          snapshot._id,
          site._id,
          site.accountId,
          extractedBatch,
        );
      }

      let finalStatus: SnapshotStatus = 'completed';
      if (pagesVisited === 0 || (extractedBatch.length === 0 && crawlErrors.length > 0)) {
        finalStatus = 'failed';
      } else if (crawlErrors.length > 0) {
        finalStatus = 'partial';
      }

      const finishedAt = new Date();
      const updatedSnapshot = await this.snapshotModel
        .findByIdAndUpdate(
          snapshot._id,
          {
            status: finalStatus,
            finishedAt,
            pagesVisited,
            documentsCount: extractedBatch.length,
            errorsCount: crawlErrors.length,
            crawlErrors: crawlErrors.slice(0, 50),
          },
          { returnDocument: 'after' },
        )
        .exec();

      if (finalStatus === 'completed' || finalStatus === 'partial') {
        await this.sitesService.setLastSnapshot(
          site._id.toString(),
          snapshot._id.toString(),
          finishedAt,
        );
      }

      return updatedSnapshot ?? snapshot;
    } catch (fatalErr: unknown) {
      const message =
        fatalErr instanceof Error ? fatalErr.message : String(fatalErr);
      this.logger.error(`Crawl failed for site ${siteId}: ${message}`);

      const failedSnapshot = await this.snapshotModel
        .findByIdAndUpdate(
          snapshot._id,
          {
            status: 'failed',
            finishedAt: new Date(),
            pagesVisited,
            documentsCount: extractedBatch.length,
            errorsCount: crawlErrors.length + 1,
            crawlErrors: [...crawlErrors, { url: site.url, message }].slice(0, 50),
          },
          { returnDocument: 'after' },
        )
        .exec();

      return failedSnapshot ?? snapshot;
    } finally {
      this.runningSites.delete(siteId);
    }
  }
}

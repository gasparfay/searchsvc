import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SitesService } from '../sites/sites.service.js';
import { CrawlerService } from './crawler.service.js';
import { parseFrequencyToMs } from './snippet-runner.js';

@Injectable()
export class CrawlerSchedulerService {
  private readonly logger = new Logger(CrawlerSchedulerService.name);
  private checking = false;

  constructor(
    private readonly sitesService: SitesService,
    private readonly crawlerService: CrawlerService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async checkScheduledSites(): Promise<void> {
    if (this.checking) return;
    this.checking = true;

    try {
      const sites = await this.sitesService.findAll();
      const now = Date.now();

      for (const site of sites) {
        const siteId = site._id.toString();
        if (this.crawlerService.isSiteCrawling(siteId)) continue;

        const intervalMs = parseFrequencyToMs(site.frequency);
        const lastRunMs = site.lastCrawledAt
          ? new Date(site.lastCrawledAt).getTime()
          : 0;

        if (now - lastRunMs >= intervalMs) {
          this.logger.log(
            `Scheduled crawl triggered for site "${site.name}" (${siteId})`,
          );
          try {
            await this.crawlerService.crawlSite(siteId);
          } catch (err: unknown) {
            this.logger.warn(
              `Scheduled crawl error for site ${siteId}: ${err instanceof Error ? err.message : String(err)}`,
            );
          }
        }
      }
    } finally {
      this.checking = false;
    }
  }
}

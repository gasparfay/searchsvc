import { Module } from '@nestjs/common';
import { SitesModule } from '../sites/sites.module.js';
import { SnapshotsModule } from '../snapshots/snapshots.module.js';
import { DocumentsModule } from '../documents/documents.module.js';
import { CrawlerController } from './crawler.controller.js';
import { CrawlerService } from './crawler.service.js';
import { CrawlerSchedulerService } from './crawler-scheduler.service.js';

@Module({
  imports: [SitesModule, SnapshotsModule, DocumentsModule],
  controllers: [CrawlerController],
  providers: [CrawlerService, CrawlerSchedulerService],
  exports: [CrawlerService],
})
export class CrawlerModule {}

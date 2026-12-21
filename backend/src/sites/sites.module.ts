import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SitesService } from './sites.service.js';
import { SitesController } from './sites.controller.js';
import { Site, SiteSchema } from './schemas/site.schema.js';
import { Snapshot, SnapshotSchema } from '../snapshots/schemas/snapshot.schema.js';
import {
  ExtractedDocument,
  ExtractedDocumentSchema,
} from '../documents/schemas/extracted-document.schema.js';
import { AccountsModule } from '../accounts/accounts.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Site.name, schema: SiteSchema },
      { name: Snapshot.name, schema: SnapshotSchema },
      { name: ExtractedDocument.name, schema: ExtractedDocumentSchema },
    ]),
    AccountsModule,
  ],
  controllers: [SitesController],
  providers: [SitesService],
  exports: [SitesService, MongooseModule],
})
export class SitesModule {}


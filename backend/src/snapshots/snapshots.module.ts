import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Snapshot, SnapshotSchema } from './schemas/snapshot.schema.js';
import {
  ExtractedDocument,
  ExtractedDocumentSchema,
} from '../documents/schemas/extracted-document.schema.js';
import { SitesModule } from '../sites/sites.module.js';
import { SnapshotsController } from './snapshots.controller.js';
import { SnapshotsService } from './snapshots.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Snapshot.name, schema: SnapshotSchema },
      { name: ExtractedDocument.name, schema: ExtractedDocumentSchema },
    ]),
    SitesModule,
  ],
  controllers: [SnapshotsController],
  providers: [SnapshotsService],
  exports: [SnapshotsService, MongooseModule],
})
export class SnapshotsModule {}

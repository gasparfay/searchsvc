import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type SnapshotStatus = 'running' | 'completed' | 'partial' | 'failed';

export type SnapshotDocument = HydratedDocument<Snapshot>;

@Schema({ _id: false })
export class CrawlErrorEntry {
  @Prop({ required: true })
  url: string;

  @Prop({ required: true })
  message: string;
}

export const CrawlErrorEntrySchema = SchemaFactory.createForClass(CrawlErrorEntry);

@Schema({ timestamps: true })
export class Snapshot {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Site',
    required: true,
    index: true,
  })
  siteId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Account',
    required: true,
    index: true,
  })
  accountId: Types.ObjectId;

  @Prop({
    type: String,
    enum: ['running', 'completed', 'partial', 'failed'],
    default: 'running',
    index: true,
  })
  status: SnapshotStatus;

  @Prop({ type: Date, default: () => new Date() })
  startedAt: Date;

  @Prop({ type: Date, required: false })
  finishedAt?: Date;

  @Prop({ default: 0, min: 0 })
  pagesVisited: number;

  @Prop({ default: 0, min: 0 })
  documentsCount: number;

  @Prop({ default: 0, min: 0 })
  errorsCount: number;

  @Prop({ type: [CrawlErrorEntrySchema], default: [] })
  crawlErrors: CrawlErrorEntry[];
}

export const SnapshotSchema = SchemaFactory.createForClass(Snapshot);
SnapshotSchema.index({ siteId: 1, startedAt: -1 });
SnapshotSchema.index({ accountId: 1, startedAt: -1 });

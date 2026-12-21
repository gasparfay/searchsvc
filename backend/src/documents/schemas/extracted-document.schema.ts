import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ExtractedDocumentModel = HydratedDocument<ExtractedDocument>;

@Schema({ timestamps: true })
export class ExtractedDocument {
  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Site',
    required: true,
    index: true,
  })
  siteId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Snapshot',
    required: true,
    index: true,
  })
  snapshotId: Types.ObjectId;

  @Prop({
    type: MongooseSchema.Types.ObjectId,
    ref: 'Account',
    required: true,
    index: true,
  })
  accountId: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, trim: true })
  url: string;

  @Prop({ default: '', trim: true })
  description: string;

  @Prop({ default: '' })
  content: string;

  @Prop({ default: 200 })
  httpStatus: number;

  @Prop({ type: MongooseSchema.Types.Mixed, required: false })
  extra?: Record<string, unknown>;

  @Prop({ type: Date, default: () => new Date() })
  crawledAt: Date;
}

export const ExtractedDocumentSchema =
  SchemaFactory.createForClass(ExtractedDocument);

ExtractedDocumentSchema.index(
  { name: 'text', description: 'text', content: 'text' },
  {
    weights: { name: 10, description: 5, content: 1 },
    name: 'extracted_document_text_idx',
  },
);
ExtractedDocumentSchema.index({ snapshotId: 1, siteId: 1 });
ExtractedDocumentSchema.index({ accountId: 1, snapshotId: 1 });

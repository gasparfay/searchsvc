import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ExtractedDocument,
  ExtractedDocumentModel,
} from './schemas/extracted-document.schema.js';
import { CreateDocumentDto } from './dto/create-document.dto.js';
import { SnapshotsService } from '../snapshots/snapshots.service.js';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectModel(ExtractedDocument.name)
    private readonly documentModel: Model<ExtractedDocumentModel>,
    private readonly snapshotsService: SnapshotsService,
  ) {}

  async create(
    createDocumentDto: CreateDocumentDto,
  ): Promise<ExtractedDocumentModel> {
    const snapshot = await this.snapshotsService.findOne(
      createDocumentDto.snapshotId,
    );

    const created = await new this.documentModel({
      siteId: snapshot.siteId,
      snapshotId: snapshot._id,
      accountId: snapshot.accountId,
      name: createDocumentDto.name,
      url: createDocumentDto.url,
      description: createDocumentDto.description ?? '',
      content: createDocumentDto.content ?? '',
      httpStatus: createDocumentDto.httpStatus ?? 200,
      extra: createDocumentDto.extra,
      crawledAt: createDocumentDto.crawledAt
        ? new Date(createDocumentDto.crawledAt)
        : new Date(),
    }).save();

    await this.snapshotsService.incrementDocumentsCount(
      snapshot._id.toString(),
      1,
    );

    return created;
  }

  async createMany(
    snapshotId: Types.ObjectId,
    siteId: Types.ObjectId,
    accountId: Types.ObjectId,
    items: Array<{
      name: string;
      url: string;
      description?: string;
      content?: string;
      httpStatus?: number;
      extra?: Record<string, unknown>;
      crawledAt?: Date;
    }>,
  ): Promise<ExtractedDocumentModel[]> {
    if (items.length === 0) return [];
    const docs = items.map((item) => ({
      siteId,
      snapshotId,
      accountId,
      name: item.name,
      url: item.url,
      description: item.description ?? '',
      content: item.content ?? '',
      httpStatus: item.httpStatus ?? 200,
      extra: item.extra,
      crawledAt: item.crawledAt ?? new Date(),
    }));
    return this.documentModel.insertMany(docs) as unknown as Promise<
      ExtractedDocumentModel[]
    >;
  }

  async findAll(filters: {
    siteId?: string;
    snapshotId?: string;
    accountId?: string;
  }): Promise<ExtractedDocumentModel[]> {
    const query: Record<string, Types.ObjectId> = {};

    if (filters.siteId) {
      if (!Types.ObjectId.isValid(filters.siteId)) {
        throw new BadRequestException(`Invalid siteId: "${filters.siteId}"`);
      }
      query.siteId = new Types.ObjectId(filters.siteId);
    }

    if (filters.snapshotId) {
      if (!Types.ObjectId.isValid(filters.snapshotId)) {
        throw new BadRequestException(
          `Invalid snapshotId: "${filters.snapshotId}"`,
        );
      }
      query.snapshotId = new Types.ObjectId(filters.snapshotId);
    }

    if (filters.accountId) {
      if (!Types.ObjectId.isValid(filters.accountId)) {
        throw new BadRequestException(
          `Invalid accountId: "${filters.accountId}"`,
        );
      }
      query.accountId = new Types.ObjectId(filters.accountId);
    }

    return this.documentModel.find(query).sort({ crawledAt: -1 }).exec();
  }

  async findOne(id: string): Promise<ExtractedDocumentModel> {
    const doc = await this.documentModel.findById(id).exec();
    if (!doc) {
      throw new NotFoundException(`Document with ID "${id}" not found`);
    }
    return doc;
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const doc = await this.documentModel.findByIdAndDelete(id).exec();
    if (!doc) {
      throw new NotFoundException(`Document with ID "${id}" not found`);
    }
    await this.snapshotsService.incrementDocumentsCount(
      doc.snapshotId.toString(),
      -1,
    );
    return { deleted: true };
  }
}

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Snapshot, SnapshotDocument } from './schemas/snapshot.schema.js';
import { CreateSnapshotDto } from './dto/create-snapshot.dto.js';
import { UpdateSnapshotDto } from './dto/update-snapshot.dto.js';
import { SitesService } from '../sites/sites.service.js';
import {
  ExtractedDocument,
  ExtractedDocumentModel,
} from '../documents/schemas/extracted-document.schema.js';

@Injectable()
export class SnapshotsService {
  constructor(
    @InjectModel(Snapshot.name)
    private readonly snapshotModel: Model<SnapshotDocument>,
    @InjectModel(ExtractedDocument.name)
    private readonly documentModel: Model<ExtractedDocumentModel>,
    private readonly sitesService: SitesService,
  ) {}

  async create(createSnapshotDto: CreateSnapshotDto): Promise<SnapshotDocument> {
    const site = await this.sitesService.findOne(createSnapshotDto.siteId);

    const created = await new this.snapshotModel({
      siteId: site._id,
      accountId: site.accountId,
      status: createSnapshotDto.status ?? 'running',
      startedAt: createSnapshotDto.startedAt
        ? new Date(createSnapshotDto.startedAt)
        : new Date(),
      finishedAt: createSnapshotDto.finishedAt
        ? new Date(createSnapshotDto.finishedAt)
        : undefined,
      pagesVisited: createSnapshotDto.pagesVisited ?? 0,
      documentsCount: createSnapshotDto.documentsCount ?? 0,
      errorsCount: createSnapshotDto.errorsCount ?? 0,
    }).save();

    if (created.status === 'completed' || created.status === 'partial') {
      await this.sitesService.setLastSnapshot(
        site._id.toString(),
        created._id.toString(),
        created.finishedAt ?? created.startedAt,
      );
    }

    return created;
  }

  async findAll(filters: {
    siteId?: string;
    accountId?: string;
  }): Promise<SnapshotDocument[]> {
    const query: Record<string, Types.ObjectId> = {};

    if (filters.siteId) {
      if (!Types.ObjectId.isValid(filters.siteId)) {
        throw new BadRequestException(`Invalid siteId: "${filters.siteId}"`);
      }
      query.siteId = new Types.ObjectId(filters.siteId);
    }

    if (filters.accountId) {
      if (!Types.ObjectId.isValid(filters.accountId)) {
        throw new BadRequestException(`Invalid accountId: "${filters.accountId}"`);
      }
      query.accountId = new Types.ObjectId(filters.accountId);
    }

    return this.snapshotModel.find(query).sort({ startedAt: -1 }).exec();
  }

  async findOne(id: string): Promise<SnapshotDocument> {
    const snapshot = await this.snapshotModel.findById(id).exec();
    if (!snapshot) {
      throw new NotFoundException(`Snapshot with ID "${id}" not found`);
    }
    return snapshot;
  }

  async update(
    id: string,
    updateSnapshotDto: UpdateSnapshotDto,
  ): Promise<SnapshotDocument> {
    const updatePayload: Record<string, unknown> = {};
    if (updateSnapshotDto.status !== undefined) {
      updatePayload.status = updateSnapshotDto.status;
    }
    if (updateSnapshotDto.startedAt !== undefined) {
      updatePayload.startedAt = new Date(updateSnapshotDto.startedAt);
    }
    if (updateSnapshotDto.finishedAt !== undefined) {
      updatePayload.finishedAt = new Date(updateSnapshotDto.finishedAt);
    }
    if (updateSnapshotDto.pagesVisited !== undefined) {
      updatePayload.pagesVisited = updateSnapshotDto.pagesVisited;
    }
    if (updateSnapshotDto.documentsCount !== undefined) {
      updatePayload.documentsCount = updateSnapshotDto.documentsCount;
    }
    if (updateSnapshotDto.errorsCount !== undefined) {
      updatePayload.errorsCount = updateSnapshotDto.errorsCount;
    }

    const updated = await this.snapshotModel
      .findByIdAndUpdate(id, updatePayload, { returnDocument: 'after' })
      .exec();
    if (!updated) {
      throw new NotFoundException(`Snapshot with ID "${id}" not found`);
    }

    if (updated.status === 'completed' || updated.status === 'partial') {
      await this.sitesService.setLastSnapshot(
        updated.siteId.toString(),
        updated._id.toString(),
        updated.finishedAt ?? updated.startedAt,
      );
    }

    return updated;
  }

  async incrementDocumentsCount(id: string, delta: number): Promise<void> {
    await this.snapshotModel
      .findByIdAndUpdate(id, { $inc: { documentsCount: delta } })
      .exec();
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const snapshot = await this.snapshotModel.findByIdAndDelete(id).exec();
    if (!snapshot) {
      throw new NotFoundException(`Snapshot with ID "${id}" not found`);
    }
    await this.documentModel.deleteMany({ snapshotId: snapshot._id }).exec();
    return { deleted: true };
  }
}

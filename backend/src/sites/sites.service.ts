import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Site, SiteDocument } from './schemas/site.schema.js';
import { Snapshot, SnapshotDocument } from '../snapshots/schemas/snapshot.schema.js';
import {
  ExtractedDocument,
  ExtractedDocumentModel,
} from '../documents/schemas/extracted-document.schema.js';
import { CreateSiteDto } from './dto/create-site.dto.js';
import { UpdateSiteDto } from './dto/update-site.dto.js';
import { AccountsService } from '../accounts/accounts.service.js';

@Injectable()
export class SitesService {
  constructor(
    @InjectModel(Site.name)
    private readonly siteModel: Model<SiteDocument>,
    @InjectModel(Snapshot.name)
    private readonly snapshotModel: Model<SnapshotDocument>,
    @InjectModel(ExtractedDocument.name)
    private readonly documentModel: Model<ExtractedDocumentModel>,
    private readonly accountsService: AccountsService,
  ) {}

  async create(createSiteDto: CreateSiteDto): Promise<SiteDocument> {
    await this.accountsService.findOne(createSiteDto.accountId);

    const createdSite = new this.siteModel({
      name: createSiteDto.name,
      url: createSiteDto.url,
      maxDepth: createSiteDto.maxDepth,
      frequency: createSiteDto.frequency,
      extractorSnippet: createSiteDto.extractorSnippet,
      pageResolverSnippet: createSiteDto.pageResolverSnippet,
      accountId: new Types.ObjectId(createSiteDto.accountId),
    });
    return createdSite.save();
  }

  async findAll(accountId?: string): Promise<SiteDocument[]> {
    if (accountId && !Types.ObjectId.isValid(accountId)) {
      throw new BadRequestException(`Invalid accountId: "${accountId}"`);
    }
    const filter = accountId ? { accountId: new Types.ObjectId(accountId) } : {};
    return this.siteModel.find(filter).sort({ createdAt: -1 }).exec();
  }

  async findOne(id: string): Promise<SiteDocument> {
    const site = await this.siteModel.findById(id).exec();
    if (!site) {
      throw new NotFoundException(`Site with ID "${id}" not found`);
    }
    return site;
  }

  async update(id: string, updateSiteDto: UpdateSiteDto): Promise<SiteDocument> {
    const updated = await this.siteModel
      .findByIdAndUpdate(id, updateSiteDto, { returnDocument: 'after' })
      .exec();
    if (!updated) {
      throw new NotFoundException(`Site with ID "${id}" not found`);
    }
    return updated;
  }

  async setLastSnapshot(
    siteId: string,
    snapshotId: string,
    crawledAt: Date,
  ): Promise<void> {
    await this.siteModel
      .findByIdAndUpdate(siteId, {
        lastSnapshotId: new Types.ObjectId(snapshotId),
        lastCrawledAt: crawledAt,
      })
      .exec();
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const result = await this.siteModel.findByIdAndDelete(id).exec();
    if (!result) {
      throw new NotFoundException(`Site with ID "${id}" not found`);
    }
    await Promise.all([
      this.snapshotModel.deleteMany({ siteId: result._id }).exec(),
      this.documentModel.deleteMany({ siteId: result._id }).exec(),
    ]);
    return { deleted: true };
  }
}

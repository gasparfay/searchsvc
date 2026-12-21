import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AccountsService } from '../accounts/accounts.service.js';
import { Site, SiteDocument } from '../sites/schemas/site.schema.js';
import {
  ExtractedDocument,
  ExtractedDocumentModel,
} from '../documents/schemas/extracted-document.schema.js';

@Injectable()
export class SearchService {
  constructor(
    private readonly accountsService: AccountsService,
    @InjectModel(Site.name)
    private readonly siteModel: Model<SiteDocument>,
    @InjectModel(ExtractedDocument.name)
    private readonly documentModel: Model<ExtractedDocumentModel>,
  ) {}

  async search(
    apiKey: string | undefined,
    q: string | undefined,
    siteId?: string,
  ): Promise<ExtractedDocumentModel[]> {
    const trimmedKey = apiKey?.trim();
    if (!trimmedKey) {
      throw new UnauthorizedException('Authorization header with API Key is required');
    }

    const account = await this.accountsService.findByApiKey(trimmedKey);
    if (!account) {
      throw new UnauthorizedException('Invalid API Key');
    }

    const trimmedQuery = q?.trim();
    if (!trimmedQuery) {
      throw new BadRequestException('Query parameter "q" is required');
    }

    const siteFilter: Record<string, unknown> = {
      accountId: account._id,
      lastSnapshotId: { $exists: true, $ne: null },
    };

    if (siteId) {
      if (!Types.ObjectId.isValid(siteId)) {
        throw new BadRequestException(`Invalid siteId: "${siteId}"`);
      }
      siteFilter._id = new Types.ObjectId(siteId);
    }

    const sites = await this.siteModel
      .find(siteFilter)
      .select('lastSnapshotId')
      .exec();

    const latestSnapshotIds = sites
      .map((site) => site.lastSnapshotId)
      .filter((id): id is Types.ObjectId => Boolean(id));

    if (latestSnapshotIds.length === 0) {
      return [];
    }

    return this.documentModel
      .find({
        accountId: account._id,
        snapshotId: { $in: latestSnapshotIds },
        $text: { $search: trimmedQuery },
      })
      .sort({ score: { $meta: 'textScore' } })
      .exec();
  }
}

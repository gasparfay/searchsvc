// Writes the OpenAPI document to ./openapi.json.
import { Module } from '@nestjs/common';
import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AccountsController } from './accounts/accounts.controller.js';
import { AccountsService } from './accounts/accounts.service.js';
import { SitesController } from './sites/sites.controller.js';
import { SitesService } from './sites/sites.service.js';
import { SnapshotsController } from './snapshots/snapshots.controller.js';
import { SnapshotsService } from './snapshots/snapshots.service.js';
import { DocumentsController } from './documents/documents.controller.js';
import { DocumentsService } from './documents/documents.service.js';
import { CrawlerController } from './crawler/crawler.controller.js';
import { CrawlerService } from './crawler/crawler.service.js';
import { SearchController } from './search/search.controller.js';
import { SearchService } from './search/search.service.js';
import { createOpenApiDocument } from './swagger.js';

// Placeholders in case auth metadata relies on env vars while generating the spec.
process.env.AUTH0_ISSUER ??= 'https://example.auth0.com/';
process.env.AUTH0_AUDIENCE ??= 'http://localhost:3001';

@Module({
  controllers: [
    AppController,
    AccountsController,
    SitesController,
    SnapshotsController,
    DocumentsController,
    CrawlerController,
    SearchController,
  ],
  providers: [
    AppService,
    { provide: AccountsService, useValue: {} },
    { provide: SitesService, useValue: {} },
    { provide: SnapshotsService, useValue: {} },
    { provide: DocumentsService, useValue: {} },
    { provide: CrawlerService, useValue: {} },
    { provide: SearchService, useValue: {} },
  ],
})
class OpenApiSpecModule {}

const app = await NestFactory.create(OpenApiSpecModule, { logger: false });
writeFileSync(
  'openapi.json',
  JSON.stringify(createOpenApiDocument(app), null, 2) + '\n',
);
await app.close();
console.log('openapi.json written');

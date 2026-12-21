import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AccountsModule } from './accounts/accounts.module.js';
import { SitesModule } from './sites/sites.module.js';
import { SnapshotsModule } from './snapshots/snapshots.module.js';
import { DocumentsModule } from './documents/documents.module.js';
import { CrawlerModule } from './crawler/crawler.module.js';
import { SearchModule } from './search/search.module.js';
import { AuthModule } from './auth/auth.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        uri:
          configService.get<string>('MONGODB_URI') ||
          'mongodb://localhost:27017/searchsvc',
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    AccountsModule,
    SitesModule,
    SnapshotsModule,
    DocumentsModule,
    CrawlerModule,
    SearchModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

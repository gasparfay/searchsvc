import { Controller, Param, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { CrawlerService } from './crawler.service.js';
import { SnapshotResponseDto } from '../snapshots/dto/snapshot-response.dto.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';

@ApiTags('sites')
@ApiBearerAuth()
@Controller('sites')
export class CrawlerController {
  constructor(private readonly crawlerService: CrawlerService) {}

  @Post(':id/crawl')
  @ApiOperation({
    operationId: 'triggerSiteCrawl',
    summary: 'Iniciar una corrida manual del crawler en segundo plano para un sitio',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del sitio a crawlear' })
  @ApiCreatedResponse({ type: SnapshotResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Sitio no encontrado' })
  @ApiConflictResponse({ description: 'Ya hay un crawl en curso para este sitio' })
  triggerCrawl(@Param('id', ParseObjectIdPipe) id: string) {
    return this.crawlerService.startCrawl(id);
  }
}

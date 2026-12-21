import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SNAPSHOT_STATUSES } from './create-snapshot.dto.js';
import type { SnapshotStatus } from '../schemas/snapshot.schema.js';

export class CrawlErrorEntryDto {
  @ApiProperty({ example: 'https://example.com/broken' })
  url: string;

  @ApiProperty({ example: 'HTTP 404 Not Found' })
  message: string;
}

export class SnapshotResponseDto {
  @ApiProperty({
    description: 'Identificador único del snapshot (ObjectId)',
    example: '6701c8b4f2a4a12e8c9d0010',
  })
  _id: string;

  @ApiProperty({
    description: 'ObjectId del sitio asociado',
    example: '6701c8b4f2a4a12e8c9d0002',
  })
  siteId: string;

  @ApiProperty({
    description: 'ObjectId de la cuenta titular',
    example: '6701c8b4f2a4a12e8c9d0001',
  })
  accountId: string;

  @ApiProperty({
    description: 'Estado de la corrida del crawler',
    enum: SNAPSHOT_STATUSES,
    example: 'completed',
  })
  status: SnapshotStatus;

  @ApiProperty({
    description: 'Fecha de inicio en formato ISO 8601',
    format: 'date-time',
  })
  startedAt: string;

  @ApiPropertyOptional({
    description: 'Fecha de finalización en formato ISO 8601',
    format: 'date-time',
  })
  finishedAt?: string;

  @ApiProperty({ description: 'Cantidad de páginas visitadas', example: 12 })
  pagesVisited: number;

  @ApiProperty({ description: 'Cantidad de documentos extraídos', example: 10 })
  documentsCount: number;

  @ApiProperty({ description: 'Cantidad de errores durante el crawl', example: 0 })
  errorsCount: number;

  @ApiPropertyOptional({
    description: 'Detalle de errores ocurridos durante el crawl',
    type: [CrawlErrorEntryDto],
  })
  crawlErrors?: CrawlErrorEntryDto[];

  @ApiPropertyOptional({ format: 'date-time' })
  createdAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  updatedAt?: string;
}

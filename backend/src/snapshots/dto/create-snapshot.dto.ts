import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  Min,
} from 'class-validator';
import type { SnapshotStatus } from '../schemas/snapshot.schema.js';

export const SNAPSHOT_STATUSES: SnapshotStatus[] = [
  'running',
  'completed',
  'partial',
  'failed',
];

export class CreateSnapshotDto {
  @ApiProperty({
    description: 'ObjectId del sitio crawleado',
    example: '6701c8b4f2a4a12e8c9d0002',
  })
  @IsMongoId()
  @IsNotEmpty()
  siteId: string;

  @ApiPropertyOptional({
    description: 'Estado inicial de la corrida',
    enum: SNAPSHOT_STATUSES,
    example: 'completed',
  })
  @IsIn(SNAPSHOT_STATUSES)
  @IsOptional()
  status?: SnapshotStatus;

  @ApiPropertyOptional({
    description: 'Fecha de inicio de la corrida (ISO 8601)',
    format: 'date-time',
  })
  @IsDateString()
  @IsOptional()
  startedAt?: string;

  @ApiPropertyOptional({
    description: 'Fecha de finalización de la corrida (ISO 8601)',
    format: 'date-time',
  })
  @IsDateString()
  @IsOptional()
  finishedAt?: string;

  @ApiPropertyOptional({ description: 'Cantidad de páginas visitadas', minimum: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  pagesVisited?: number;

  @ApiPropertyOptional({ description: 'Cantidad de documentos extraídos', minimum: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  documentsCount?: number;

  @ApiPropertyOptional({ description: 'Cantidad de errores registrados', minimum: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  errorsCount?: number;
}

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
} from 'class-validator';

export class CreateDocumentDto {
  @ApiProperty({
    description: 'ObjectId del snapshot al que pertenece el documento',
    example: '6701c8b4f2a4a12e8c9d0010',
  })
  @IsMongoId()
  @IsNotEmpty()
  snapshotId: string;

  @ApiProperty({
    description: 'Título o nombre extraído de la página',
    example: 'Catálogo de Productos',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'URL de la página visitada',
    format: 'uri',
    example: 'https://example.com/catalogo',
  })
  @IsUrl({ require_tld: false, require_protocol: true })
  @IsNotEmpty()
  url: string;

  @ApiPropertyOptional({
    description: 'Descripción extraída (og:description, meta description o párrafo)',
    example: 'Listado completo de productos disponibles.',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Texto extraído indexable por el motor de búsqueda',
    example: 'Contenido completo de la página visitada...',
  })
  @IsString()
  @IsOptional()
  content?: string;

  @ApiPropertyOptional({
    description: 'Código de estado HTTP obtenido al visitar la página',
    example: 200,
    minimum: 100,
    maximum: 599,
  })
  @IsInt()
  @Min(100)
  @Max(599)
  @IsOptional()
  httpStatus?: number;

  @ApiPropertyOptional({
    description: 'Campos adicionales devueltos por un extractorSnippet personalizado',
    type: 'object',
    additionalProperties: true,
  })
  @IsObject()
  @IsOptional()
  extra?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Fecha de captura (ISO 8601)',
    format: 'date-time',
  })
  @IsDateString()
  @IsOptional()
  crawledAt?: string;
}

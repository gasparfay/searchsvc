import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DocumentResponseDto {
  @ApiProperty({
    description: 'Identificador único del documento extraído (ObjectId)',
    example: '6701c8b4f2a4a12e8c9d0020',
  })
  _id: string;

  @ApiProperty({
    description: 'ObjectId del sitio asociado',
    example: '6701c8b4f2a4a12e8c9d0002',
  })
  siteId: string;

  @ApiProperty({
    description: 'ObjectId del snapshot donde fue capturado',
    example: '6701c8b4f2a4a12e8c9d0010',
  })
  snapshotId: string;

  @ApiProperty({
    description: 'ObjectId de la cuenta titular',
    example: '6701c8b4f2a4a12e8c9d0001',
  })
  accountId: string;

  @ApiProperty({
    description: 'Título o nombre extraído de la página',
    example: 'Catálogo de Productos',
  })
  name: string;

  @ApiProperty({
    description: 'URL de la página visitada',
    format: 'uri',
    example: 'https://example.com/catalogo',
  })
  url: string;

  @ApiProperty({
    description: 'Descripción extraída de la página',
    example: 'Listado completo de productos disponibles.',
  })
  description: string;

  @ApiProperty({
    description: 'Texto extraído e indexado',
    example: 'Contenido completo de la página visitada...',
  })
  content: string;

  @ApiProperty({
    description: 'Código de estado HTTP de la respuesta',
    example: 200,
  })
  httpStatus: number;

  @ApiPropertyOptional({
    description: 'Campos adicionales devueltos por el extractorSnippet',
    type: 'object',
    additionalProperties: true,
  })
  extra?: Record<string, unknown>;

  @ApiProperty({
    description: 'Fecha de captura en formato ISO 8601',
    format: 'date-time',
  })
  crawledAt: string;

  @ApiPropertyOptional({ format: 'date-time' })
  createdAt?: string;

  @ApiPropertyOptional({ format: 'date-time' })
  updatedAt?: string;
}

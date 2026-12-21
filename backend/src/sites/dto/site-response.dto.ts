import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SiteResponseDto {
  @ApiProperty({
    description: 'Identificador único del sitio (ObjectId)',
    example: '6701c8b4f2a4a12e8c9d0002',
  })
  _id: string;

  @ApiProperty({
    description: 'Identificador de la cuenta titular del sitio (ObjectId)',
    example: '6701c8b4f2a4a12e8c9d0001',
  })
  accountId: string;

  @ApiProperty({
    description: 'Nombre identificatorio del sitio',
    example: 'Documentación Corporativa',
  })
  name: string;

  @ApiProperty({
    description: 'URL base del sitio a crawlear',
    format: 'uri',
    example: 'https://example.com',
  })
  url: string;

  @ApiProperty({
    description: 'Profundidad máxima de enlaces a seguir desde la portada',
    minimum: 1,
    default: 2,
    example: 2,
  })
  maxDepth: number;

  @ApiProperty({
    description: 'Frecuencia o expresión de programación del crawling',
    default: 'daily',
    example: 'Cada 24 horas',
  })
  frequency: string;

  @ApiProperty({
    description: 'Snippet JavaScript (Cheerio) para extraer documentos de cada página',
    example: "function extract(request, response) { const $ = response.body; return [{ name: $('title').text(), url: request.url, description: $('p').first().text() }]; }",
  })
  extractorSnippet: string;

  @ApiPropertyOptional({
    description: 'Snippet JavaScript opcional para resolver enlaces a visitar',
    example: "function pageResolver(request, response) { const $ = response.body; const links = []; $('a[href]').each(function () { links.push($(this).attr('href')); }); return links; }",
  })
  pageResolverSnippet?: string;

  @ApiPropertyOptional({
    description: 'ObjectId del último snapshot exitoso del sitio (usado en búsquedas)',
    example: '6701c8b4f2a4a12e8c9d0010',
  })
  lastSnapshotId?: string;

  @ApiPropertyOptional({
    description: 'Fecha de la última corrida completada (ISO 8601)',
    format: 'date-time',
  })
  lastCrawledAt?: string;

  @ApiPropertyOptional({
    description: 'Fecha de creación en formato ISO 8601',
    format: 'date-time',
  })
  createdAt?: string;

  @ApiPropertyOptional({
    description: 'Fecha de última actualización en formato ISO 8601',
    format: 'date-time',
  })
  updatedAt?: string;
}

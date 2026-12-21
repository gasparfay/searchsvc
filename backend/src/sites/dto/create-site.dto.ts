import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsMongoId, IsNotEmpty, IsOptional, IsString, IsUrl, Min } from 'class-validator';

export class CreateSiteDto {
  @ApiProperty({
    description: 'Identificador de la cuenta titular (ObjectId)',
    example: '6701c8b4f2a4a12e8c9d0001',
  })
  @IsMongoId()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'Nombre identificatorio del sitio',
    example: 'Documentación Corporativa',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'URL base del sitio a visitar/crawlear',
    format: 'uri',
    example: 'https://example.com',
  })
  @IsUrl({ require_tld: false, require_protocol: true })
  @IsNotEmpty()
  url: string;

  @ApiPropertyOptional({
    description: 'Cantidad de niveles de hojas a inspeccionar (por defecto: 2)',
    minimum: 1,
    example: 2,
  })
  @IsInt()
  @Min(1)
  @IsOptional()
  maxDepth?: number;

  @ApiPropertyOptional({
    description: 'Frecuencia con la que se ejecuta el crawling (por defecto: daily)',
    example: 'Cada 24 horas',
  })
  @IsString()
  @IsOptional()
  frequency?: string;

  @ApiProperty({
    description: 'Snippet JavaScript (Cheerio) para extraer datos de cada página',
    example: "function extract(request, response) { const $ = response.body; return [{ name: $('title').text(), url: request.url, description: $('p').first().text() }]; }",
  })
  @IsString()
  @IsNotEmpty()
  extractorSnippet: string;

  @ApiPropertyOptional({
    description: 'Snippet JavaScript opcional para resolver los enlaces a visitar',
    example: "function pageResolver(request, response) { const $ = response.body; const links = []; $('a[href]').each(function () { links.push($(this).attr('href')); }); return links; }",
  })
  @IsString()
  @IsOptional()
  pageResolverSnippet?: string;
}

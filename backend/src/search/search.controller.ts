import { Controller, Get, Headers, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';
import { DocumentResponseDto } from '../documents/dto/document-response.dto.js';
import { SearchService } from './search.service.js';

@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get()
  @ApiSecurity('ApiKeyAuth')
  @ApiOperation({
    operationId: 'searchDocuments',
    summary: 'Buscar documentos extraídos por keyphrase usando API Key',
  })
  @ApiQuery({
    name: 'q',
    required: true,
    description: 'Palabras clave (keyphrase) a buscar mediante índice $text',
    example: 'productos oferta',
  })
  @ApiQuery({
    name: 'siteId',
    required: false,
    description: 'ObjectId opcional para acotar la búsqueda a un sitio de la cuenta',
  })
  @ApiOkResponse({ type: [DocumentResponseDto] })
  @ApiBadRequestResponse({ description: 'Parámetro q faltante o siteId inválido' })
  @ApiUnauthorizedResponse({ description: 'Header Authorization faltante o API Key inválida' })
  search(
    @Headers('authorization') authorization?: string,
    @Query('q') q?: string,
    @Query('siteId') siteId?: string,
  ) {
    return this.searchService.search(authorization, q, siteId);
  }
}

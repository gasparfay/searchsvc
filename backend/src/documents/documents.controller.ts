import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { DocumentsService } from './documents.service.js';
import { CreateDocumentDto } from './dto/create-document.dto.js';
import { DocumentResponseDto } from './dto/document-response.dto.js';
import { DeleteResponseDto } from '../common/dto/delete-response.dto.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';

@ApiTags('documents')
@ApiBearerAuth()
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post()
  @ApiOperation({
    operationId: 'createDocument',
    summary: 'Guardar un documento extraído asociado a un snapshot',
  })
  @ApiCreatedResponse({ type: DocumentResponseDto })
  @ApiBadRequestResponse({ description: 'Datos inválidos' })
  @ApiNotFoundResponse({ description: 'Snapshot no encontrado' })
  create(@Body() createDocumentDto: CreateDocumentDto) {
    return this.documentsService.create(createDocumentDto);
  }

  @Get()
  @ApiOperation({
    operationId: 'listDocuments',
    summary: 'Listar documentos extraídos (filtrables por snapshotId, siteId o accountId)',
  })
  @ApiQuery({
    name: 'snapshotId',
    required: false,
    description: 'ObjectId del snapshot',
  })
  @ApiQuery({
    name: 'siteId',
    required: false,
    description: 'ObjectId del sitio',
  })
  @ApiQuery({
    name: 'accountId',
    required: false,
    description: 'ObjectId de la cuenta',
  })
  @ApiOkResponse({ type: [DocumentResponseDto] })
  @ApiBadRequestResponse({ description: 'Filtro con ObjectId inválido' })
  findAll(
    @Query('snapshotId') snapshotId?: string,
    @Query('siteId') siteId?: string,
    @Query('accountId') accountId?: string,
  ) {
    return this.documentsService.findAll({ snapshotId, siteId, accountId });
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'getDocument',
    summary: 'Obtener un documento extraído por ID',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del documento' })
  @ApiOkResponse({ type: DocumentResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Documento no encontrado' })
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.documentsService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({
    operationId: 'deleteDocument',
    summary: 'Eliminar un documento extraído',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del documento' })
  @ApiOkResponse({ type: DeleteResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Documento no encontrado' })
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.documentsService.remove(id);
  }
}

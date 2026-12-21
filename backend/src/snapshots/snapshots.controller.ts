import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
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
import { SnapshotsService } from './snapshots.service.js';
import { CreateSnapshotDto } from './dto/create-snapshot.dto.js';
import { UpdateSnapshotDto } from './dto/update-snapshot.dto.js';
import { SnapshotResponseDto } from './dto/snapshot-response.dto.js';
import { DeleteResponseDto } from '../common/dto/delete-response.dto.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';

@ApiTags('snapshots')
@ApiBearerAuth()
@Controller('snapshots')
export class SnapshotsController {
  constructor(private readonly snapshotsService: SnapshotsService) {}

  @Post()
  @ApiOperation({
    operationId: 'createSnapshot',
    summary: 'Registrar un nuevo snapshot / corrida de crawling',
  })
  @ApiCreatedResponse({ type: SnapshotResponseDto })
  @ApiBadRequestResponse({ description: 'Parámetros inválidos' })
  @ApiNotFoundResponse({ description: 'Sitio no encontrado' })
  create(@Body() createSnapshotDto: CreateSnapshotDto) {
    return this.snapshotsService.create(createSnapshotDto);
  }

  @Get()
  @ApiOperation({
    operationId: 'listSnapshots',
    summary: 'Listar snapshots / corridas (filtrables por siteId o accountId)',
  })
  @ApiQuery({
    name: 'siteId',
    required: false,
    description: 'ObjectId del sitio para filtrar sus snapshots',
  })
  @ApiQuery({
    name: 'accountId',
    required: false,
    description: 'ObjectId de la cuenta para listar corridas en monitoreo',
  })
  @ApiOkResponse({ type: [SnapshotResponseDto] })
  @ApiBadRequestResponse({ description: 'Filtro con ObjectId inválido' })
  findAll(
    @Query('siteId') siteId?: string,
    @Query('accountId') accountId?: string,
  ) {
    return this.snapshotsService.findAll({ siteId, accountId });
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'getSnapshot',
    summary: 'Obtener detalle de un snapshot por ID',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del snapshot' })
  @ApiOkResponse({ type: SnapshotResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Snapshot no encontrado' })
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.snapshotsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'updateSnapshot',
    summary: 'Actualizar estado o métricas de un snapshot',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del snapshot' })
  @ApiOkResponse({ type: SnapshotResponseDto })
  @ApiBadRequestResponse({ description: 'Datos o ID inválidos' })
  @ApiNotFoundResponse({ description: 'Snapshot no encontrado' })
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() updateSnapshotDto: UpdateSnapshotDto,
  ) {
    return this.snapshotsService.update(id, updateSnapshotDto);
  }

  @Delete(':id')
  @ApiOperation({
    operationId: 'deleteSnapshot',
    summary: 'Eliminar un snapshot y sus documentos extraídos',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del snapshot' })
  @ApiOkResponse({ type: DeleteResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Snapshot no encontrado' })
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.snapshotsService.remove(id);
  }
}

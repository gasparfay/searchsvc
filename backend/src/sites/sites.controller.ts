import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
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
import { SitesService } from './sites.service.js';
import { CreateSiteDto } from './dto/create-site.dto.js';
import { UpdateSiteDto } from './dto/update-site.dto.js';
import { SiteResponseDto } from './dto/site-response.dto.js';
import { DeleteResponseDto } from '../common/dto/delete-response.dto.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';

@ApiTags('sites')
@ApiBearerAuth()
@Controller('sites')
export class SitesController {
  constructor(private readonly sitesService: SitesService) {}

  @Post()
  @ApiOperation({
    operationId: 'createSite',
    summary: 'Registrar un nuevo sitio para crawling',
  })
  @ApiCreatedResponse({ type: SiteResponseDto })
  @ApiBadRequestResponse({ description: 'Parámetros del sitio inválidos' })
  @ApiNotFoundResponse({ description: 'Cuenta titular no encontrada' })
  create(@Body() createSiteDto: CreateSiteDto) {
    return this.sitesService.create(createSiteDto);
  }

  @Get()
  @ApiOperation({
    operationId: 'listSites',
    summary: 'Listar sitios registrados (opcionalmente filtrados por cuenta)',
  })
  @ApiQuery({
    name: 'accountId',
    required: false,
    description: 'ObjectId de la cuenta para filtrar sus sitios',
  })
  @ApiOkResponse({ type: [SiteResponseDto] })
  @ApiBadRequestResponse({ description: 'accountId con formato inválido' })
  findAll(@Query('accountId') accountId?: string) {
    return this.sitesService.findAll(accountId);
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'getSite',
    summary: 'Obtener configuración de un sitio por ID',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del sitio' })
  @ApiOkResponse({ type: SiteResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Sitio no encontrado' })
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.sitesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'updateSite',
    summary: 'Actualizar configuración de un sitio',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del sitio' })
  @ApiOkResponse({ type: SiteResponseDto })
  @ApiBadRequestResponse({ description: 'Datos o ID inválidos' })
  @ApiNotFoundResponse({ description: 'Sitio no encontrado' })
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() updateSiteDto: UpdateSiteDto,
  ) {
    return this.sitesService.update(id, updateSiteDto);
  }

  @Delete(':id')
  @ApiOperation({
    operationId: 'deleteSite',
    summary: 'Eliminar un sitio',
  })
  @ApiParam({ name: 'id', description: 'ObjectId del sitio' })
  @ApiOkResponse({ type: DeleteResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Sitio no encontrado' })
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.sitesService.remove(id);
  }
}

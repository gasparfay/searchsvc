import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AccountsService } from './accounts.service.js';
import { CreateAccountDto } from './dto/create-account.dto.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';
import { AccountResponseDto } from './dto/account-response.dto.js';
import { DeleteResponseDto } from '../common/dto/delete-response.dto.js';
import { ParseObjectIdPipe } from '../common/pipes/parse-object-id.pipe.js';

@ApiTags('accounts')
@ApiBearerAuth()
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post()
  @ApiOperation({
    operationId: 'createAccount',
    summary: 'Crear una nueva cuenta',
  })
  @ApiCreatedResponse({ type: AccountResponseDto })
  @ApiBadRequestResponse({ description: 'Datos de cuenta inválidos' })
  @ApiConflictResponse({ description: 'Email o API Key ya registrado' })
  create(@Body() createAccountDto: CreateAccountDto) {
    return this.accountsService.create(createAccountDto);
  }

  @Get()
  @ApiOperation({
    operationId: 'listAccounts',
    summary: 'Listar todas las cuentas registradas',
  })
  @ApiOkResponse({ type: [AccountResponseDto] })
  findAll() {
    return this.accountsService.findAll();
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'getAccount',
    summary: 'Obtener una cuenta por ID',
  })
  @ApiParam({ name: 'id', description: 'ObjectId de la cuenta' })
  @ApiOkResponse({ type: AccountResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Cuenta no encontrada' })
  findOne(@Param('id', ParseObjectIdPipe) id: string) {
    return this.accountsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'updateAccount',
    summary: 'Actualizar datos de una cuenta',
  })
  @ApiParam({ name: 'id', description: 'ObjectId de la cuenta' })
  @ApiOkResponse({ type: AccountResponseDto })
  @ApiBadRequestResponse({ description: 'Datos o ID inválidos' })
  @ApiNotFoundResponse({ description: 'Cuenta no encontrada' })
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() updateAccountDto: UpdateAccountDto,
  ) {
    return this.accountsService.update(id, updateAccountDto);
  }

  @Post(':id/regenerate-api-key')
  @ApiOperation({
    operationId: 'regenerateAccountApiKey',
    summary: 'Regenerar el API Key UUID de la cuenta',
  })
  @ApiParam({ name: 'id', description: 'ObjectId de la cuenta' })
  @ApiCreatedResponse({ type: AccountResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Cuenta no encontrada' })
  regenerateApiKey(@Param('id', ParseObjectIdPipe) id: string) {
    return this.accountsService.regenerateApiKey(id);
  }

  @Delete(':id')
  @ApiOperation({
    operationId: 'deleteAccount',
    summary: 'Eliminar una cuenta',
  })
  @ApiParam({ name: 'id', description: 'ObjectId de la cuenta' })
  @ApiOkResponse({ type: DeleteResponseDto })
  @ApiBadRequestResponse({ description: 'ID con formato inválido' })
  @ApiNotFoundResponse({ description: 'Cuenta no encontrada' })
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.accountsService.remove(id);
  }
}

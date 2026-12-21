import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AccountResponseDto {
  @ApiProperty({
    description: 'Identificador único de la cuenta (ObjectId)',
    example: '6701c8b4f2a4a12e8c9d0001',
  })
  _id: string;

  @ApiProperty({
    description: 'Nombre del titular de la cuenta',
    example: 'Gaspar Fay',
  })
  name: string;

  @ApiProperty({
    description: 'Correo electrónico único de la cuenta',
    example: 'gasparfay@gmail.com',
  })
  email: string;

  @ApiProperty({
    description: 'API Key UUID utilizada para autenticar búsquedas en GET /search',
    format: 'uuid',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  apiKey: string;

  @ApiPropertyOptional({
    description: 'Identificador de usuario vinculado vía SSO (Auth0 / Google)',
    example: 'google-oauth2|10928374651928374',
  })
  auth0Id?: string;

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

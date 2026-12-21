import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAccountDto {
  @ApiProperty({
    description: 'Nombre del titular de la cuenta',
    example: 'Gaspar Fay',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    description: 'Correo electrónico único de la cuenta',
    example: 'gasparfay@gmail.com',
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({
    description: 'API Key opcional; si se omite, se genera un UUID automáticamente',
    format: 'uuid',
  })
  @IsString()
  @IsOptional()
  apiKey?: string;

  @ApiPropertyOptional({
    description: 'Identificador de usuario SSO (Auth0 / Google)',
    example: 'google-oauth2|10928374651928374',
  })
  @IsString()
  @IsOptional()
  auth0Id?: string;
}

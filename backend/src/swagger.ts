import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export function createOpenApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Search Service API')
    .setDescription(
      'API REST para gestión de cuentas, configuración de sitios web a crawlear, inspección de snapshots y búsqueda full-text.',
    )
    .setVersion('1.0')
    .addTag('system', 'Estado y verificación del servicio')
    .addTag('accounts', 'Gestión de cuentas y API Keys')
    .addTag('sites', 'Configuración de sitios a crawlear')
    .addTag('snapshots', 'Snapshots y corridas históricas del crawler')
    .addTag('documents', 'Documentos extraídos e indexados')
    .addTag('search', 'Búsqueda full-text externa autenticada por API Key')
    .addBearerAuth()
    .addApiKey(
      {
        type: 'apiKey',
        name: 'Authorization',
        in: 'header',
        description: 'API Key UUID asignada a la cuenta para consultas de búsqueda',
      },
      'ApiKeyAuth',
    )
    .build();

  return SwaggerModule.createDocument(app, config);
}

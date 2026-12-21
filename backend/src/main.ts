import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { createOpenApiDocument } from './swagger.js';

// Loads backend/.env (AUTH0_*, PORT, MONGODB_URI, CORS_ORIGIN) if present.
try {
  process.loadEnvFile();
} catch {
  // no .env: fall back to variables already in the environment
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const corsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean)
    : true;

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger UI at /api, raw OpenAPI JSON at /api-json
  SwaggerModule.setup('api', app, createOpenApiDocument(app));

  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();

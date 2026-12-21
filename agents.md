# AGENTS.md

Guía técnica de contexto, arquitectura y convenciones del repositorio `searchsvc`. Resume el alcance funcional de la especificación (`Search Service.pdf`), las decisiones técnicas vigentes y el flujo de trabajo para extender el sistema de forma consistente.

---

## 1. Alcance del sistema

`searchsvc` es una plataforma de crawling y búsqueda full-text sobre sitios web registrados por usuarios:

1. **Registro de sitios**: cada cuenta configura sitios con URL base, profundidad máxima de exploración (`maxDepth`), frecuencia de ejecución y snippets JavaScript (Cheerio) para extracción de documentos (`extract`) y resolución opcional de enlaces (`pageResolver`).
2. **Recolección periódica**: tareas programadas visitan las páginas respetando `maxDepth`, ejecutan los snippets configurados y persisten cada corrida como un snapshot con sus documentos extraídos en MongoDB.
3. **Exploración y monitoreo**: la aplicación web permite administrar sitios, revisar corridas/snapshots y navegar los documentos capturados.
4. **Búsqueda externa**: endpoint `GET /search?q=<keyphrase>` autenticado mediante header `Authorization: <apiKey>`, respaldado por índices `$text` de MongoDB y acotado a los sitios de la cuenta titular.
5. **Acceso SSO**: autenticación de usuarios mediante Auth0 (compatible con Google ID) verificada por JWT RS256 en el backend.

---

## 2. Stack y convenciones técnicas

### Backend (`backend/` — puerto `3001`)
- **Runtime y lenguaje**: Node.js 20+, TypeScript con ESM nativo (`"type": "module"`, `moduleResolution: "nodenext"`, target `ES2023`).
  - Convención ESM: todos los imports relativos en TypeScript deben incluir la extensión `.js` (por ejemplo, `import { Site } from './schemas/site.schema.js'`).
- **Framework**: NestJS 12 sobre Express.
- **Persistencia**: MongoDB Atlas con `@nestjs/mongoose` y Mongoose 9, configurado mediante `MONGODB_URI`.
- **Autenticación**: `@nestjs/passport`, `passport-jwt` y `jwks-rsa` verificando tokens Bearer RS256 emitidos por Auth0 (`AUTH0_ISSUER`, `AUTH0_AUDIENCE`) mediante guard global `JwtAuthGuard` (`APP_GUARD`). Las rutas abiertas se anotan con `@Public()`.
- **Validación y pipes**: `ValidationPipe` global en `backend/src/main.ts` (`whitelist: true`, `transform: true`, `forbidNonWhitelisted: true`) y `ParseObjectIdPipe` en `backend/src/common/pipes/parse-object-id.pipe.ts` para parámetros `:id`.
- **Calidad y pruebas**: Oxlint con chequeo de tipos (`npm run lint`) y Vitest (`npm run test`, `npm run test:e2e`).

### Frontend (`frontend/` — puerto `3000`)
- **Framework**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4.
- **Autenticación**: Auth.js v5 (`next-auth`) con proveedor `Auth0` (`frontend/src/auth.ts`), solicitando `audience: process.env.AUTH0_AUDIENCE` para recibir un access token JWT utilizable contra el backend.
- **UI**: primitivas reutilizables en `frontend/src/components/ui/` y componentes de dominio en `frontend/src/components/`. `AuthGate` protege las vistas hasta que el usuario inicia sesión con Auth0.
- **Estado y capa HTTP**: `AppContext` (`frontend/src/context/AppContext.tsx`) consume el backend a través del cliente tipado `api` (`frontend/src/lib/api.ts`), construido con `openapi-fetch` y un middleware que agrega `Authorization: Bearer <accessToken>`.

---

## 3. Contrato OpenAPI (Backend -> Frontend)

La comunicación entre frontend y backend se rige por una especificación **OpenAPI 3.0** generada desde NestJS (`@nestjs/swagger`) como única fuente de verdad:

1. **Definición en backend**:
   - Los DTOs de entrada y respuesta (`Create*Dto`, `Update*Dto`, `*ResponseDto`) declaran metadatos con `@ApiProperty` / `@ApiPropertyOptional`.
   - Los controladores anotan tags, `operationId`, seguridad (`@ApiBearerAuth()`) y respuestas (`@ApiOkResponse`, `@ApiCreatedResponse`, etc.).
   - `backend/src/swagger.ts` centraliza `createOpenApiDocument(app)` con `DocumentBuilder`.
   - En runtime, el backend sirve Swagger UI en `http://localhost:3001/api` y la spec JSON en `http://localhost:3001/api-json`.
2. **Exportación de la especificación**:
   - `cd backend && npm run openapi` compila y ejecuta `backend/src/openapi.ts`, generando `backend/openapi.json`.
3. **Generación de tipos y consumo en frontend**:
   - `cd frontend && npm run api:types` ejecuta `openapi-typescript ../backend/openapi.json -o src/lib/api-types.ts`.
   - `frontend/src/lib/api.ts` instancia `createClient<paths>({ baseUrl })` con `openapi-fetch` y el middleware `withAuth`.

Al agregar o modificar cualquier endpoint o DTO en `backend/`, el flujo estándar es:
1. Actualizar DTOs/controladores y decoradores Swagger.
2. Ejecutar `npm run openapi` en `backend/`.
3. Ejecutar `npm run api:types` y `npm run typecheck` en `frontend/`.

---

## 4. Modelo de dominio implementado

### `Account` (`backend/src/accounts/`)
Representa la cuenta titular propietaria de los sitios y del API Key de búsqueda.
- Campos: `_id`, `name`, `email` (único, lowercase), `apiKey` (UUID generado con `crypto.randomUUID()`, índice único), `auth0Id` (opcional, sparse), `createdAt`, `updatedAt`.
- Virtual `sites`: relación 1:N hacia `Site` (`localField: '_id'`, `foreignField: 'accountId'`).
- Endpoints (protegidos por Bearer JWT):
  - `POST /accounts`
  - `GET /accounts`
  - `GET /accounts/:id`
  - `PATCH /accounts/:id`
  - `POST /accounts/:id/regenerate-api-key`
  - `DELETE /accounts/:id`

### `Site` (`backend/src/sites/`)
Representa la configuración de crawling de un sitio web perteneciente a una cuenta.
- Campos: `_id`, `accountId` (ObjectId requerido con índice hacia `Account`), `name`, `url`, `maxDepth` (default `2`), `frequency` (default `'daily'`), `extractorSnippet`, `pageResolverSnippet` (opcional), `lastSnapshotId` (ObjectId opcional hacia el último `Snapshot` exitoso, usado como referencia en búsquedas), `lastCrawledAt` (Date opcional), `createdAt`, `updatedAt`.
- Reglas de negocio:
  - `SitesService.create()` verifica la existencia de `accountId` antes de persistir.
  - `UpdateSiteDto` omite `accountId` (`OmitType`) para impedir la transferencia de titularidad de un sitio.
- Endpoints (protegidos por Bearer JWT):
  - `POST /sites`
  - `GET /sites` (filtro opcional `?accountId=<objectId>`)
  - `GET /sites/:id`
  - `PATCH /sites/:id`
  - `DELETE /sites/:id`

### `Snapshot` (`backend/src/snapshots/`)
Modela cada corrida del crawler sobre un sitio (unifica el historial de fotos de `/sites/[id]` y el monitoreo de corridas de `/monitor`).
- Campos: `_id`, `siteId` (ObjectId ref `Site`), `accountId` (ObjectId ref `Account`), `status` (`running | completed | partial | failed`), `startedAt`, `finishedAt`, `pagesVisited`, `documentsCount`, `errorsCount`, `crawlErrors` (`[{ url, message }]`), `createdAt`, `updatedAt`.
- Reglas de negocio:
  - Al finalizar en `completed` o `partial`, actualiza automáticamente `Site.lastSnapshotId` y `Site.lastCrawledAt`.
  - Eliminar un snapshot elimina en cascada sus `ExtractedDocument`.
- Endpoints (protegidos por Bearer JWT):
  - `POST /snapshots`
  - `GET /snapshots` (filtros opcionales `?siteId=<id>&accountId=<id>`)
  - `GET /snapshots/:id`
  - `PATCH /snapshots/:id`
  - `DELETE /snapshots/:id`

### `ExtractedDocument` (`backend/src/documents/`)
Representa los datos extraídos de cada página visitada dentro de un snapshot.
- Campos: `_id`, `siteId`, `snapshotId`, `accountId`, `name`, `url`, `description`, `content`, `httpStatus`, `extra` (opcional, para campos adicionales de `extractorSnippet`), `crawledAt`, `createdAt`, `updatedAt`.
- Índices: índice compuesto `$text` sobre `name` (peso 10), `description` (peso 5) y `content` (peso 1) para búsquedas por relevancia (`textScore`), más índices `{ snapshotId: 1, siteId: 1 }` y `{ accountId: 1, snapshotId: 1 }`.
- Endpoints (protegidos por Bearer JWT):
  - `POST /documents`
  - `GET /documents` (filtros opcionales `?snapshotId=<id>&siteId=<id>&accountId=<id>`)
  - `GET /documents/:id`
  - `DELETE /documents/:id`

### Sistema (`backend/src/app.controller.ts`)
- `GET /` (`@Public()`) — respuesta base del servicio.
- `GET /health` (`@Public()`) — verificación de estado (`{ status, timestamp }`) para monitoreo y healthchecks de despliegue.

---

## 5. Estado de integración y trabajo pendiente

### Integrado actualmente
- Autenticación SSO con Auth0 en frontend (`next-auth` con `trustHost: true` para reverse proxy) y validación JWT RS256 contra JWKS en backend (`JwtAuthGuard` + tests unitarios con servidor JWKS local).
- Contrato OpenAPI 3.0 (`backend/openapi.json`) consumido con `openapi-typescript` + `openapi-fetch`.
- Persistencia real en MongoDB Atlas para `Account`, `Site`, `Snapshot` y `ExtractedDocument` (con índice `$text` y `Site.lastSnapshotId`), conectada a `/sites`, `/sites/[id]`, `/sites/[id]/docs/[docId]`, `/monitor` y `/config`.
- Motor de crawling en `backend/src/crawler/` (`cheerio`, sandbox `node:vm` con timeout de 2s, timeout HTTP de 10s, tope de 50 páginas por corrida, BFS por `maxDepth`, resolver same-origin por defecto, disparo manual `POST /sites/:id/crawl` y scheduler `@Cron` con `@nestjs/schedule`).
- Búsqueda externa (`GET /search?q=<keyphrase>`, filtro opcional `&siteId=<id>`) en `backend/src/search/`: ruta `@Public()` autenticada por header `Authorization: <apiKey>`, consulta `$text` de MongoDB acotada al **último snapshot** (`Site.lastSnapshotId`) de los sitios de la cuenta, ordenada por relevancia (`textScore`), conectada desde `/playground`.
- Empaquetado de producción para **Coolify** mediante `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` (`output: "standalone"`) y `.env.example` raíz.

---

## 6. Estructura del repositorio

```text
searchsvc/
├── docker-compose.yml                  # Orquestación de producción (Coolify) para backend y frontend
├── .env.example                        # Variables de entorno requeridas en Coolify
├── Search Service.pdf                  # Enunciado de requerimientos
├── agents.md                           # Contexto y guía técnica del proyecto
├── backend/
│   ├── Dockerfile                      # Build multi-stage NestJS + healthcheck /health
│   ├── .env.example                    # PORT, MONGODB_URI, CORS_ORIGIN, AUTH0_ISSUER, AUTH0_AUDIENCE
│   ├── openapi.json                    # Especificación OpenAPI 3.0 generada
│   ├── package.json
│   ├── nest-cli.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── main.ts                     # Bootstrap, CORS, ValidationPipe y Swagger (/api, /api-json)
│   │   ├── swagger.ts                  # DocumentBuilder compartido
│   │   ├── openapi.ts                  # Generador CLI de openapi.json
│   │   ├── app.module.ts               # Módulo raíz (Mongoose, AuthModule, Accounts, Sites)
│   │   ├── app.controller.ts           # Endpoints públicos (/, /health)
│   │   ├── auth/                       # JwtStrategy, JwtAuthGuard, @Public, @CurrentUser, AuthModule, spec
│   │   ├── common/
│   │   │   ├── dto/                    # DeleteResponseDto, HealthResponseDto
│   │   │   └── pipes/                  # ParseObjectIdPipe
│   │   ├── accounts/                   # Módulo de cuentas (schema, dto, controller, service)
│   │   ├── sites/                      # Módulo de sitios (schema, dto, controller, service)
│   │   ├── snapshots/                  # Módulo de snapshots y corridas del crawler
│   │   ├── documents/                  # Módulo de documentos extraídos (con índice $text)
│   │   ├── crawler/                    # Motor BFS con Cheerio, sandbox vm, POST /sites/:id/crawl y scheduler
│   │   └── search/                     # Endpoint público GET /search con API Key y búsqueda $text
│   └── test/
│       └── app.e2e-spec.ts             # Pruebas E2E de API con JWKS local
└── frontend/
    ├── Dockerfile                      # Build multi-stage Next.js standalone
    ├── .env.example                    # AUTH_SECRET, AUTH_AUTH0_*, AUTH0_AUDIENCE, NEXT_PUBLIC_API_URL
    ├── package.json
    └── src/
        ├── auth.ts                     # Configuración Auth.js v5 + proveedor Auth0
        ├── app/
        │   ├── api/auth/[...nextauth]/ # Handlers Auth.js (/api/auth/*)
        │   └── ...                     # Rutas App Router (/sites, /monitor, /playground, /config)
        ├── components/                 # Componentes UI, AuthGate y componentes de dominio
        ├── context/AppContext.tsx      # Estado global sincronizado con el backend vía OpenAPI
        ├── lib/
        │   ├── config.ts               # Configuración centralizada de URLs
        │   ├── api-types.ts            # Tipos generados por openapi-typescript
        │   └── api.ts                  # Cliente tipado openapi-fetch + middleware Bearer
        └── types/index.ts              # Tipos de dominio del frontend
```

---

## 7. Comandos habituales

```bash
# Backend (desde backend/)
npm run start:dev          # Desarrollo con hot-reload (puerto 3001)
npm run build              # Compilación TypeScript
npm run openapi            # Actualiza backend/openapi.json
npm run lint               # Oxlint type-aware
npm run test               # Tests unitarios (incluye JwtAuthGuard con JWKS local)
npm run test:e2e           # Tests de integración contra MongoDB

# Frontend (desde frontend/)
npm run api:types          # Regenera src/lib/api-types.ts desde ../backend/openapi.json
npm run dev                # Desarrollo (puerto 3000)
npm run typecheck          # Verificación estricta de tipos (tsc --noEmit)
npm run lint               # ESLint
npm run build              # Build de producción Next.js
```

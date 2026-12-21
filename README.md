# Search Service (`searchsvc`)

Plataforma de crawling y búsqueda full-text sobre sitios web. Permite:

- **Registrar sitios** indicando URL base, profundidad máxima (`maxDepth`), frecuencia y snippets JavaScript (Cheerio) para extraer datos (`extract`) y resolver enlaces (`pageResolver`, opcional).
- **Crawlear páginas** de forma programada (cron) o manual, guardando cada corrida como un **snapshot** con los documentos extraídos en MongoDB.
- **Explorar y monitorear** corridas, snapshots y documentos desde el panel web.
- **Buscar desde apps externas** mediante `GET /search?q=<keyphrase>` autenticado con `Authorization: <API Key>` (índice `$text` de MongoDB sobre el último snapshot de cada sitio).
- **Autenticación SSO** con Auth0 (incluye Google ID) y validación JWT RS256 en el backend.

---

## Estructura

- [`backend/`](./backend) — API REST en NestJS + Mongoose + Cheerio + Swagger/OpenAPI (puerto `3001`).
- [`frontend/`](./frontend) — Panel web en Next.js (App Router) + Auth.js (Auth0) + cliente tipado OpenAPI (puerto `3000`).
- [`docker-compose.yml`](./docker-compose.yml) — Orquestación lista para despliegue en Coolify.
- [`backend/openapi.json`](./backend/openapi.json) — Especificación OpenAPI 3.0 compartida entre backend y frontend.

---

## Configuración de Auth0 (requerida)

Tanto en local como en producción se requiere un tenant de [Auth0](https://auth0.com/) con:

1. **Application** (tipo *Regular Web Application*):
   - **Allowed Callback URLs:** `http://localhost:3000/api/auth/callback/auth0` *(sumar `https://<tu-frontend>/api/auth/callback/auth0` en producción)*
   - **Allowed Logout URLs / Web Origins:** `http://localhost:3000` *(sumar `https://<tu-frontend>` en producción)*
   - **Conexión SSO:** habilitar Google (`google-oauth2`) y/o *Username-Password-Authentication*.
2. **API** (*Resource Server*):
   - **Identifier (`AUTH0_AUDIENCE`):** `http://localhost:3001` *(debe coincidir en backend y frontend)*
   - **Signing Algorithm:** `RS256`

---

## Despliegue en Coolify

1. Crear un recurso **Docker Compose** apuntando a este repositorio (`/docker-compose.yml`).
2. Si usás un MongoDB alojado en el mismo Coolify, activar **Connect To Predefined Network**.
3. Asignar dominios HTTPS a `backend` (`:3001`) y `frontend` (`:3000`).
4. Cargar las variables de entorno definidas en [`.env.example`](./.env.example):
   - `MONGODB_URI`, `CORS_ORIGIN` (URL pública del frontend), `NEXT_PUBLIC_API_URL` (URL pública del backend, marcada **Available at Buildtime**), `AUTH0_ISSUER` *(con `/` al final)*, `AUTH_AUTH0_ISSUER`, `AUTH0_AUDIENCE`, `AUTH_AUTH0_ID`, `AUTH_AUTH0_SECRET`, `AUTH_SECRET`, `CRAWLER_MAX_PAGES`.
5. Agregar la URL pública del frontend en la aplicación de Auth0 (Callback, Logout y Web Origins).
6. Ejecutar **Deploy** (el backend expone healthcheck en `/health` y Swagger en `/api`).

---

## Desarrollo local

**Requisitos:** Node.js 20+, instancia de MongoDB y el tenant de Auth0 configurado arriba.

```bash
# Backend (puerto 3001 — Swagger en /api y /api-json)
cd backend
cp .env.example .env
npm install
npm run start:dev

# Frontend (puerto 3000)
cd frontend
cp .env.example .env.local
npx auth secret
npm install
npm run dev
```

### Sincronizar contrato OpenAPI

```bash
cd backend && npm run openapi
cd ../frontend && npm run api:types
```

### Tests

```bash
cd backend && npm test && npm run test:e2e
```

---

## Stack

- **Backend:** NestJS, TypeScript, MongoDB / Mongoose, Cheerio, `@nestjs/schedule`, Passport JWT / JWKS, Swagger / OpenAPI, Vitest, Oxlint.
- **Frontend:** Next.js, React, TypeScript, Tailwind CSS, Auth.js (Auth0), `openapi-fetch`, `openapi-typescript`.

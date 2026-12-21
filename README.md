# Search Service (`searchsvc`)

A web crawling and full-text search platform. It allows users to register websites, run scheduled extraction jobs to parse structured data with Cheerio, store documents in MongoDB, and query indexed content through a fast text search API.

## Project Structure

- **[`backend/`](./backend)**: RESTful API built with **NestJS**, **MongoDB** (Mongoose), **OpenAPI / Swagger**, and **Auth0 JWT** verification (port `3001`).
- **[`frontend/`](./frontend)**: Web interface built with **Next.js** (App Router), **React**, **Tailwind CSS**, **Auth.js (Auth0)**, and a typed **OpenAPI** client (`openapi-fetch` + `openapi-typescript`) (port `3000`).
- **[`backend/openapi.json`](./backend/openapi.json)**: Generated OpenAPI 3.0 specification consumed by the frontend.

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20+ recommended)
- [MongoDB](https://www.mongodb.com/) instance (MongoDB Atlas)
- [Auth0](https://auth0.com/) tenant (Regular Web Application + API with RS256)

### 1. Auth0 Configuration

1. Create a **Regular Web Application** in Auth0:
   - Allowed Callback URLs: `http://localhost:3000/api/auth/callback/auth0`
   - Allowed Logout URLs: `http://localhost:3000`
   - Allowed Web Origins: `http://localhost:3000`
2. Create an **API** in Auth0:
   - Identifier (`AUTH0_AUDIENCE`): `http://localhost:3001`
   - Signing Algorithm: `RS256`

### 2. Backend

```bash
cd backend
cp .env.example .env
# Fill MONGODB_URI, AUTH0_ISSUER (with trailing slash) and AUTH0_AUDIENCE
npm install
npm run start:dev
```

- API base URL: `http://localhost:3001`
- Swagger UI: `http://localhost:3001/api`
- OpenAPI JSON: `http://localhost:3001/api-json`

Run tests:

```bash
npm test
npm run test:e2e
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env.local
# Fill AUTH_AUTH0_ID, AUTH_AUTH0_SECRET, AUTH_AUTH0_ISSUER, AUTH0_AUDIENCE
npx auth secret
npm install
npm run dev
```

- Web app: `http://localhost:3000`

### 4. Syncing the OpenAPI Contract

Whenever backend DTOs or endpoints change:

```bash
cd backend && npm run openapi
cd ../frontend && npm run api:types
```

### 5. Deploying on Coolify (Docker Compose)

The root [`docker-compose.yml`](./docker-compose.yml) builds both `backend` (port `3001`, healthcheck at `/health`) and `frontend` (port `3000`, Next.js standalone) and connects to MongoDB Atlas via `MONGODB_URI`:

1. Create a **Docker Compose** resource in Coolify pointing to this repository (`docker-compose.yml`).
2. Assign public HTTPS domains to `frontend` (`:3000`) and `backend` (`:3001`).
3. Configure the environment variables listed in [`.env.example`](./.env.example) (making sure `NEXT_PUBLIC_API_URL` is available at build time and `CORS_ORIGIN` matches the frontend domain).
4. Add the production frontend domain to your Auth0 application's **Allowed Callback URLs** (`https://<frontend-domain>/api/auth/callback/auth0`), **Allowed Logout URLs**, and **Allowed Web Origins**.

---

## Tech Stack

- **Backend:** Node.js, NestJS, TypeScript, MongoDB / Mongoose, Passport JWT / JWKS, Swagger / OpenAPI, Vitest, Oxlint
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Auth.js (Auth0), `openapi-fetch`, `openapi-typescript`, ESLint

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { createSign, generateKeyPairSync, KeyObject } from 'node:crypto';
import { createServer, Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module.js';

const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
function signToken(key: KeyObject, payload: object) {
  const data = `${b64({ alg: 'RS256', typ: 'JWT', kid: 'e2e' })}.${b64(payload)}`;
  const sig = createSign('RSA-SHA256')
    .update(data)
    .sign(key)
    .toString('base64url');
  return `${data}.${sig}`;
}

describe('Search Service API (e2e)', () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
  });
  const audience = 'http://localhost:3001';
  let jwks: Server;
  let issuer: string;
  let bearerToken: string;
  let app: INestApplication<App>;
  let createdAccountId: string | undefined;
  let createdAccountApiKey: string | undefined;
  let createdSiteId: string | undefined;

  beforeAll(async () => {
    const jwk = publicKey.export({ format: 'jwk' });
    jwks = createServer((_req, res) =>
      res.end(
        JSON.stringify({
          keys: [{ ...jwk, kid: 'e2e', use: 'sig', alg: 'RS256' }],
        }),
      ),
    );
    await new Promise<void>((resolve) => jwks.listen(0, resolve));
    issuer = `http://localhost:${(jwks.address() as AddressInfo).port}/`;
    process.env.AUTH0_ISSUER = issuer;
    process.env.AUTH0_AUDIENCE = audience;

    bearerToken = signToken(privateKey, {
      iss: issuer,
      aud: audience,
      sub: 'auth0|e2e-user',
      email: 'e2e@example.com',
      exp: Math.floor(Date.now() / 1000) + 300,
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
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
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      if (createdSiteId) {
        await request(app.getHttpServer())
          .delete(`/sites/${createdSiteId}`)
          .set('Authorization', `Bearer ${bearerToken}`);
      }
      if (createdAccountId) {
        await request(app.getHttpServer())
          .delete(`/accounts/${createdAccountId}`)
          .set('Authorization', `Bearer ${bearerToken}`);
      }
      await app.close();
    }
    if (jwks) {
      jwks.close();
    }
  });

  it('GET / returns greeting (public)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('GET /health returns status ok (public)', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('GET /accounts rejects unauthenticated requests with 401', async () => {
    await request(app.getHttpServer()).get('/accounts').expect(401);
  });

  it('CRUD /accounts + regenerate-api-key', async () => {
    const email = `e2e-${Date.now()}@example.com`;
    const createRes = await request(app.getHttpServer())
      .post('/accounts')
      .set('Authorization', `Bearer ${bearerToken}`)
      .send({ name: 'Test User', email })
      .expect(201);

    createdAccountId = createRes.body._id;
    expect(createdAccountId).toBeDefined();
    expect(createRes.body.apiKey).toBeDefined();
    const initialApiKey = createRes.body.apiKey;

    const patchRes = await request(app.getHttpServer())
      .patch(`/accounts/${createdAccountId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .send({ name: 'Updated User' })
      .expect(200);
    expect(patchRes.body.name).toBe('Updated User');

    const regenRes = await request(app.getHttpServer())
      .post(`/accounts/${createdAccountId}/regenerate-api-key`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(201);
    expect(regenRes.body.apiKey).not.toBe(initialApiKey);
    createdAccountApiKey = regenRes.body.apiKey;
  });

  it('CRUD /sites linked to account + returns 400 on invalid ObjectId', async () => {
    expect(createdAccountId).toBeDefined();

    await request(app.getHttpServer())
      .get('/sites/not-an-object-id')
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(400);

    const createSiteRes = await request(app.getHttpServer())
      .post('/sites')
      .set('Authorization', `Bearer ${bearerToken}`)
      .send({
        accountId: createdAccountId,
        name: 'Example Docs',
        url: 'https://example.com',
        maxDepth: 2,
        frequency: 'Cada 24 horas',
        extractorSnippet: 'function extract() { return []; }',
      })
      .expect(201);

    createdSiteId = createSiteRes.body._id;
    expect(createSiteRes.body.accountId).toBe(createdAccountId);

    const listRes = await request(app.getHttpServer())
      .get(`/sites?accountId=${createdAccountId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    expect(Array.isArray(listRes.body)).toBe(true);
    expect(listRes.body.some((s: { _id: string }) => s._id === createdSiteId)).toBe(true);

    const patchRes = await request(app.getHttpServer())
      .patch(`/sites/${createdSiteId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .send({ maxDepth: 3 })
      .expect(200);
    expect(patchRes.body.maxDepth).toBe(3);

    // Create Snapshot -> Document -> verify Site.lastSnapshotId and cascade delete
    const snapRes = await request(app.getHttpServer())
      .post('/snapshots')
      .set('Authorization', `Bearer ${bearerToken}`)
      .send({
        siteId: createdSiteId,
        status: 'completed',
        pagesVisited: 3,
      })
      .expect(201);
    const snapshotId = snapRes.body._id;
    expect(snapshotId).toBeDefined();

    const updatedSiteRes = await request(app.getHttpServer())
      .get(`/sites/${createdSiteId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    expect(updatedSiteRes.body.lastSnapshotId).toBe(snapshotId);

    const docRes = await request(app.getHttpServer())
      .post('/documents')
      .set('Authorization', `Bearer ${bearerToken}`)
      .send({
        snapshotId,
        name: 'Home Example',
        url: 'https://example.com/',
        description: 'Página principal',
        content: 'Contenido indexable de prueba',
      })
      .expect(201);
    expect(docRes.body.snapshotId).toBe(snapshotId);

    const docsListRes = await request(app.getHttpServer())
      .get(`/documents?snapshotId=${snapshotId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    expect(docsListRes.body.length).toBe(1);

    // GET /search without API key -> 401
    await request(app.getHttpServer()).get('/search?q=indexable').expect(401);

    // GET /search with valid account API key -> returns matching doc from latest snapshot
    expect(createdAccountApiKey).toBeDefined();
    const searchRes = await request(app.getHttpServer())
      .get('/search?q=indexable')
      .set('Authorization', createdAccountApiKey!)
      .expect(200);
    expect(Array.isArray(searchRes.body)).toBe(true);
    expect(searchRes.body.length).toBe(1);
    expect(searchRes.body[0].name).toBe('Home Example');
    expect(searchRes.body[0].score).toBeUndefined();

    await request(app.getHttpServer())
      .delete(`/snapshots/${snapshotId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);

    const delRes = await request(app.getHttpServer())
      .delete(`/sites/${createdSiteId}`)
      .set('Authorization', `Bearer ${bearerToken}`)
      .expect(200);
    expect(delRes.body.deleted).toBe(true);
    createdSiteId = undefined;
  });
});

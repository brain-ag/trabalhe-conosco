import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { createApp } from '../../src/create-app';
import { ProducerService } from '../../src/producers/application/producer.service';
import { PrismaService } from '../../src/platform/persistence/prisma.service';
import {
  createPersistenceClient,
  disconnectPersistenceClient
} from '../../src/platform/persistence/create-persistence-client';

const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  'postgresql://agro_brain:local_only_change_me@localhost:5432/agro_brain_test';

function findRepoRoot(startDir: string): string {
  let current = startDir;
  while (!existsSync(path.join(current, 'prisma.config.ts'))) {
    const parent = path.dirname(current);
    if (parent === current) {
      throw new Error('Unable to locate repository root');
    }
    current = parent;
  }
  return current;
}

interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    timestamp: string;
    requestId: string;
  };
}

function expectSharedErrorEnvelope(
  body: ApiErrorEnvelope,
  expected: { code: string; requestId: string }
): void {
  expect(body.error.code).toBe(expected.code);
  expect(body.error.requestId).toBe(expected.requestId);
  expect(typeof body.error.message).toBe('string');
  expect(typeof body.error.timestamp).toBe('string');
  expect(body.error.message.length).toBeGreaterThan(0);
  expect(body.error.message).not.toMatch(/ECONNREFUSED|prisma|stack|password/i);
}

describe('API contract and observability (PostgreSQL)', () => {
  let app: NestFastifyApplication;
  const repoRoot = findRepoRoot(process.cwd());

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl;
    execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
      cwd: repoRoot,
      env: { ...process.env, DATABASE_URL: testDatabaseUrl },
      stdio: 'pipe'
    });

    const client = createPersistenceClient(testDatabaseUrl);
    await client.$executeRawUnsafe(`
      TRUNCATE TABLE harvest_crops, harvests, crops, farms, producers RESTART IDENTITY CASCADE
    `);
    await disconnectPersistenceClient(client);

    app = await createApp({ enableSwaggerUi: false });
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    const client = createPersistenceClient(testDatabaseUrl);
    await client.$executeRawUnsafe(`
      TRUNCATE TABLE harvest_crops, harvests, crops, farms, producers RESTART IDENTITY CASCADE
    `);
    await disconnectPersistenceClient(client);
    jest.restoreAllMocks();
  });

  const server = () => app.getHttpServer() as Parameters<typeof request>[0];

  it('returns readiness 200 with request id when PostgreSQL is available', async () => {
    const response = await request(server())
      .get('/api/v1/health')
      .set('x-request-id', 'health-req-0001')
      .expect(200);

    expect(response.headers['x-request-id']).toBe('health-req-0001');
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('returns readiness 503 SERVICE_NOT_READY when PostgreSQL ping fails', async () => {
    const prisma = app.get(PrismaService);
    jest.spyOn(prisma, '$queryRaw').mockRejectedValue(
      new Error('ECONNREFUSED 127.0.0.1:5432 connection refused')
    );

    const response = await request(server())
      .get('/api/v1/health')
      .set('x-request-id', 'health-req-0503')
      .expect(503);

    expect(response.headers['x-request-id']).toBe('health-req-0503');
    expectSharedErrorEnvelope(response.body as ApiErrorEnvelope, {
      code: 'SERVICE_NOT_READY',
      requestId: 'health-req-0503'
    });
    expect((response.body as ApiErrorEnvelope).error.message).toBe(
      'Application is not ready'
    );
    expect(JSON.stringify(response.body)).not.toMatch(
      /ECONNREFUSED|127\.0\.0\.1|connection refused|prisma/i
    );
  });

  it('keeps a uniform ApiErrorResponse envelope for 400/404/409/500/503', async () => {
    const badRequest = await request(server())
      .post('/api/v1/producers')
      .set('x-request-id', 'error-req-0400')
      .send({ document: '123', name: 'Invalid' })
      .expect(400);
    expectSharedErrorEnvelope(badRequest.body as ApiErrorEnvelope, {
      code: 'INVALID_DOCUMENT',
      requestId: 'error-req-0400'
    });
    expect(JSON.stringify(badRequest.body)).not.toMatch(/\d{11}/);

    const notFound = await request(server())
      .get('/api/v1/producers/00000000-0000-4000-8000-000000000099')
      .set('x-request-id', 'error-req-0404')
      .expect(404);
    expectSharedErrorEnvelope(notFound.body as ApiErrorEnvelope, {
      code: 'RESOURCE_NOT_FOUND',
      requestId: 'error-req-0404'
    });

    await request(server())
      .post('/api/v1/producers')
      .send({ document: '390.533.447-05', name: 'Maria Silva' })
      .expect(201);

    const conflict = await request(server())
      .post('/api/v1/producers')
      .set('x-request-id', 'error-req-0409')
      .send({ document: '390.533.447-05', name: 'Other Name' })
      .expect(409);
    expectSharedErrorEnvelope(conflict.body as ApiErrorEnvelope, {
      code: 'DOCUMENT_ALREADY_EXISTS',
      requestId: 'error-req-0409'
    });

    const producers = app.get(ProducerService);
    jest
      .spyOn(producers, 'getById')
      .mockRejectedValue(new Error('boom internal postgres detail'));

    const internal = await request(server())
      .get('/api/v1/producers/00000000-0000-4000-8000-000000000001')
      .set('x-request-id', 'error-req-0500')
      .expect(500);
    expectSharedErrorEnvelope(internal.body as ApiErrorEnvelope, {
      code: 'INTERNAL_ERROR',
      requestId: 'error-req-0500'
    });
    expect((internal.body as ApiErrorEnvelope).error.message).toBe(
      'An unexpected error occurred'
    );
    expect(JSON.stringify(internal.body)).not.toMatch(/boom|postgres/i);

    const prisma = app.get(PrismaService);
    jest.spyOn(prisma, '$queryRaw').mockRejectedValue(new Error('pg is down'));

    const unavailable = await request(server())
      .get('/api/v1/health')
      .set('x-request-id', 'error-req-0503')
      .expect(503);
    expectSharedErrorEnvelope(unavailable.body as ApiErrorEnvelope, {
      code: 'SERVICE_NOT_READY',
      requestId: 'error-req-0503'
    });
  });

  it('exposes consolidated OpenAPI paths, health operation and error schema', async () => {
    const response = await request(server()).get('/openapi.json').expect(200);
    const document = response.body as {
      paths: Record<string, unknown>;
      components: { schemas: Record<string, unknown> };
    };

    expect(document.paths['/api/v1/health']).toBeDefined();
    expect(document.paths['/api/v1/producers']).toBeDefined();
    expect(document.paths['/api/v1/farms/{farmId}']).toBeDefined();
    expect(document.paths['/api/v1/harvests/{harvestId}']).toBeDefined();
    expect(document.paths['/api/v1/dashboard']).toBeDefined();

    const healthGet = document.paths['/api/v1/health'] as {
      get?: { operationId?: string; responses?: Record<string, unknown> };
    };
    expect(healthGet.get?.operationId).toBe('getHealth');
    expect(healthGet.get?.responses?.['200']).toBeDefined();
    expect(healthGet.get?.responses?.['503']).toBeDefined();

    expect(document.components.schemas.ApiErrorResponseDto).toBeDefined();
    expect(document.components.schemas.ApiErrorBodyDto).toBeDefined();
    expect(document.components.schemas.HealthResponseDto).toBeDefined();
  });

  it('materializes OpenAPI document for the openapi:export workflow', async () => {
    const { buildOpenApiDocument } = await import('../../src/create-app');
    const document = buildOpenApiDocument(app);
    const tmpPath = path.join(
      repoRoot,
      'docs',
      `.openapi-export-test-${process.pid}.json`
    );

    writeFileSync(tmpPath, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
    try {
      const exported = JSON.parse(readFileSync(tmpPath, 'utf8')) as {
        paths: Record<string, unknown>;
        components: { schemas: Record<string, unknown> };
      };
      expect(exported.paths['/api/v1/health']).toBeDefined();
      expect(exported.components.schemas.ApiErrorResponseDto).toBeDefined();
    } finally {
      unlinkSync(tmpPath);
    }
  });
});

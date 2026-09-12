import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { createApp } from '../../src/create-app';
import {
  createPersistenceClient,
  disconnectPersistenceClient
} from '../../src/platform/persistence/create-persistence-client';
import { toFarmAreaDecimals } from '../../src/platform/persistence/decimal-hectare-mapper';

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

describe('Producer API (PostgreSQL)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl;
    execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
      cwd: findRepoRoot(process.cwd()),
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
  });

  const server = () => app.getHttpServer() as Parameters<typeof request>[0];

  it('creates a producer with valid masked CPF and returns derived documentType', async () => {
    const response = await request(server())
      .post('/api/v1/producers')
      .set('x-request-id', 'test-req-create-001')
      .send({ document: '390.533.447-05', name: 'Maria Silva' })
      .expect(201);

    expect(response.headers.location).toBe(`/api/v1/producers/${response.body.id}`);
    expect(response.headers['x-request-id']).toBe('test-req-create-001');
    expect(response.body).toMatchObject({
      documentType: 'CPF',
      document: '39053344705',
      name: 'Maria Silva'
    });
  });

  it('creates a producer with valid CNPJ', async () => {
    const response = await request(server())
      .post('/api/v1/producers')
      .send({ document: '11.222.333/0001-81', name: 'Agro LTDA' })
      .expect(201);

    expect(response.body).toMatchObject({
      documentType: 'CNPJ',
      document: '11222333000181'
    });
  });

  it('rejects invalid CPF with 400 INVALID_DOCUMENT and requestId', async () => {
    const response = await request(server())
      .post('/api/v1/producers')
      .set('x-request-id', 'test-req-invalid-cpf')
      .send({ document: '111.444.777-05', name: 'Invalid' })
      .expect(400);

    expect(response.body.error).toMatchObject({
      code: 'INVALID_DOCUMENT',
      requestId: 'test-req-invalid-cpf'
    });
    expect(JSON.stringify(response.body)).not.toMatch(/11144477705/);
  });

  it('rejects invalid CNPJ with 400', async () => {
    const response = await request(server())
      .post('/api/v1/producers')
      .send({ document: '11.222.333/0001-82', name: 'Invalid' })
      .expect(400);

    expect(response.body.error.code).toBe('INVALID_DOCUMENT');
  });

  it('rejects duplicate documents with 409', async () => {
    await request(server())
      .post('/api/v1/producers')
      .send({ document: '39053344705', name: 'First' })
      .expect(201);

    const response = await request(server())
      .post('/api/v1/producers')
      .send({ document: '390.533.447-05', name: 'Second' })
      .expect(409);

    expect(response.body.error.code).toBe('DOCUMENT_ALREADY_EXISTS');
  });

  it('lists producers with pagination metadata', async () => {
    await request(server())
      .post('/api/v1/producers')
      .send({ document: '39053344705', name: 'One' })
      .expect(201);
    await request(server())
      .post('/api/v1/producers')
      .send({ document: '11222333000181', name: 'Two' })
      .expect(201);

    const response = await request(server())
      .get('/api/v1/producers')
      .query({ page: 1, pageSize: 1 })
      .expect(200);

    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({
      farms: [],
      crops: []
    });
    expect(response.body.meta).toEqual({
      page: 1,
      pageSize: 1,
      totalItems: 2,
      totalPages: 2
    });
  });

  it('lists producers with farm and crop summaries and supports filters', async () => {
    const maria = await request(server())
      .post('/api/v1/producers')
      .send({ document: '39053344705', name: 'Maria Silva' })
      .expect(201);
    await request(server())
      .post('/api/v1/producers')
      .send({ document: '11222333000181', name: 'Agro Norte LTDA' })
      .expect(201);

    const farm = await request(server())
      .post(`/api/v1/producers/${maria.body.id}/farms`)
      .send({
        name: 'Fazenda Boa Vista',
        city: 'Ribeirão Preto',
        state: 'SP',
        totalArea: '100.00',
        agriculturalArea: '60.00',
        vegetationArea: '40.00'
      })
      .expect(201);

    const harvest = await request(server())
      .post(`/api/v1/farms/${farm.body.id}/harvests`)
      .send({ label: 'Safra 2021' })
      .expect(201);

    await request(server())
      .post(`/api/v1/harvests/${harvest.body.id}/crops`)
      .send({ name: 'Soja' })
      .expect(201);

    const listed = await request(server()).get('/api/v1/producers').expect(200);
    const mariaItem = listed.body.items.find(
      (item: { id: string }) => item.id === maria.body.id
    );
    expect(mariaItem).toMatchObject({
      farms: ['Fazenda Boa Vista'],
      crops: ['Soja']
    });

    const byName = await request(server())
      .get('/api/v1/producers')
      .query({ name: 'maria' })
      .expect(200);
    expect(byName.body.items).toHaveLength(1);
    expect(byName.body.items[0].name).toBe('Maria Silva');

    const byCrop = await request(server())
      .get('/api/v1/producers')
      .query({ crop: 'soja' })
      .expect(200);
    expect(byCrop.body.items).toHaveLength(1);
    expect(byCrop.body.items[0].id).toBe(maria.body.id);

    const byFarm = await request(server())
      .get('/api/v1/producers')
      .query({ farm: 'boa vista' })
      .expect(200);
    expect(byFarm.body.items).toHaveLength(1);

    const byDocument = await request(server())
      .get('/api/v1/producers')
      .query({ document: '390.533' })
      .expect(200);
    expect(byDocument.body.items).toHaveLength(1);
  });

  it('gets an existing producer and returns 404 for missing ones', async () => {
    const created = await request(server())
      .post('/api/v1/producers')
      .send({ document: '39053344705', name: 'Find me' })
      .expect(201);

    await request(server())
      .get(`/api/v1/producers/${created.body.id}`)
      .expect(200);

    const missing = await request(server())
      .get(`/api/v1/producers/${randomUUID()}`)
      .expect(404);

    expect(missing.body.error.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('updates producer and conflicts on duplicate document', async () => {
    const first = await request(server())
      .post('/api/v1/producers')
      .send({ document: '39053344705', name: 'First' })
      .expect(201);
    const second = await request(server())
      .post('/api/v1/producers')
      .send({ document: '11222333000181', name: 'Second' })
      .expect(201);

    await request(server())
      .patch(`/api/v1/producers/${first.body.id}`)
      .send({ name: 'First Updated' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.name).toBe('First Updated');
      });

    const conflict = await request(server())
      .patch(`/api/v1/producers/${second.body.id}`)
      .send({ document: '39053344705' })
      .expect(409);

    expect(conflict.body.error.code).toBe('DOCUMENT_ALREADY_EXISTS');
  });

  it('deletes a producer without farms and returns 404 for missing deletes', async () => {
    const created = await request(server())
      .post('/api/v1/producers')
      .send({ document: '39053344705', name: 'Delete me' })
      .expect(201);

    await request(server())
      .delete(`/api/v1/producers/${created.body.id}`)
      .expect(204);

    await request(server())
      .delete(`/api/v1/producers/${created.body.id}`)
      .expect(404);
  });

  it('deletes a producer aggregate including related farms, harvests, and crops', async () => {
    const created = await request(server())
      .post('/api/v1/producers')
      .send({ document: '39053344705', name: 'With farm' })
      .expect(201);

    const farmId = randomUUID();
    const harvestId = randomUUID();
    const cropId = randomUUID();
    const client = createPersistenceClient(testDatabaseUrl);
    await client.farm.create({
      data: {
        id: farmId,
        producerId: created.body.id,
        name: 'Farm',
        city: 'City',
        state: 'SP',
        ...toFarmAreaDecimals({
          totalArea: '10',
          agriculturalArea: '6',
          vegetationArea: '4'
        })
      }
    });
    await client.harvest.create({
      data: {
        id: harvestId,
        farmId,
        label: 'Safra 2021',
        labelKey: 'safra 2021'
      }
    });
    await client.crop.create({
      data: {
        id: cropId,
        name: 'Milho',
        normalizedName: 'milho'
      }
    });
    await client.harvestCrop.create({
      data: {
        harvestId,
        cropId
      }
    });
    await disconnectPersistenceClient(client);

    await request(server())
      .delete(`/api/v1/producers/${created.body.id}`)
      .expect(204);

    const verify = createPersistenceClient(testDatabaseUrl);
    expect(await verify.producer.count()).toBe(0);
    expect(await verify.farm.count()).toBe(0);
    expect(await verify.harvest.count()).toBe(0);
    expect(await verify.harvestCrop.count()).toBe(0);
    expect(await verify.crop.count()).toBe(0);
    await disconnectPersistenceClient(verify);
  });

  it('exposes OpenAPI document including producer paths', async () => {
    const response = await request(server()).get('/openapi.json').expect(200);
    expect(response.body.paths['/api/v1/producers']).toBeDefined();
    expect(response.body.paths['/api/v1/producers/{producerId}']).toBeDefined();
  });
});

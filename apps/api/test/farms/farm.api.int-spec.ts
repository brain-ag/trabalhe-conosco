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

describe('Farm API (PostgreSQL)', () => {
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

  async function createProducer(name = 'Maria Silva'): Promise<string> {
    const response = await request(server())
      .post('/api/v1/producers')
      .send({ document: '390.533.447-05', name })
      .expect(201);
    return response.body.id as string;
  }

  const validFarmBody = {
    name: 'Fazenda Boa Vista',
    city: 'Ribeirão Preto',
    state: 'sp',
    totalArea: '100.50',
    agriculturalArea: '60.25',
    vegetationArea: '40.25'
  };

  it('creates a farm for an existing producer with decimal string areas', async () => {
    const producerId = await createProducer();

    const response = await request(server())
      .post(`/api/v1/producers/${producerId}/farms`)
      .set('x-request-id', 'test-req-farm-create')
      .send(validFarmBody)
      .expect(201);

    expect(response.headers.location).toBe(`/api/v1/farms/${response.body.id}`);
    expect(response.headers['x-request-id']).toBe('test-req-farm-create');
    expect(response.body).toMatchObject({
      producerId,
      name: 'Fazenda Boa Vista',
      city: 'Ribeirão Preto',
      state: 'SP',
      totalArea: '100.5',
      agriculturalArea: '60.25',
      vegetationArea: '40.25',
      crops: []
    });
    expect(typeof response.body.totalArea).toBe('string');
  });

  it('returns 404 when creating a farm for a missing producer', async () => {
    const response = await request(server())
      .post(`/api/v1/producers/${randomUUID()}/farms`)
      .send(validFarmBody)
      .expect(404);

    expect(response.body.error.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('lists farms for a producer and returns 404 for missing producer', async () => {
    const producerId = await createProducer();
    await request(server())
      .post(`/api/v1/producers/${producerId}/farms`)
      .send(validFarmBody)
      .expect(201);

    const listed = await request(server())
      .get(`/api/v1/producers/${producerId}/farms`)
      .expect(200);

    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].producerId).toBe(producerId);
    expect(listed.body[0].crops).toEqual([]);

    const missing = await request(server())
      .get(`/api/v1/producers/${randomUUID()}/farms`)
      .expect(404);
    expect(missing.body.error.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('gets, updates, and deletes a farm without harvests', async () => {
    const producerId = await createProducer();
    const created = await request(server())
      .post(`/api/v1/producers/${producerId}/farms`)
      .send(validFarmBody)
      .expect(201);

    await request(server())
      .get(`/api/v1/farms/${created.body.id}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe(created.body.id);
      });

    const updated = await request(server())
      .patch(`/api/v1/farms/${created.body.id}`)
      .send({ name: 'Fazenda Atualizada', city: 'Campinas' })
      .expect(200);

    expect(updated.body).toMatchObject({
      name: 'Fazenda Atualizada',
      city: 'Campinas',
      totalArea: '100.5',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    });

    await request(server()).delete(`/api/v1/farms/${created.body.id}`).expect(204);
    await request(server()).get(`/api/v1/farms/${created.body.id}`).expect(404);
  });

  it('rejects invalid area values with 400 INVALID_FARM_AREAS', async () => {
    const producerId = await createProducer();

    for (const body of [
      { ...validFarmBody, totalArea: '-1' },
      { ...validFarmBody, agriculturalArea: 'NaN' },
      { ...validFarmBody, vegetationArea: 'Infinity' },
      { ...validFarmBody, totalArea: '01.0' },
      {
        ...validFarmBody,
        totalArea: '100',
        agriculturalArea: '70',
        vegetationArea: '40'
      }
    ]) {
      const response = await request(server())
        .post(`/api/v1/producers/${producerId}/farms`)
        .send(body)
        .expect(400);
      expect(response.body.error.code).toBe('INVALID_FARM_AREAS');
    }
  });

  it('validates PATCH against the final persisted area state', async () => {
    const producerId = await createProducer();
    const created = await request(server())
      .post(`/api/v1/producers/${producerId}/farms`)
      .send({
        ...validFarmBody,
        totalArea: '100',
        agriculturalArea: '60',
        vegetationArea: '40'
      })
      .expect(201);

    const response = await request(server())
      .patch(`/api/v1/farms/${created.body.id}`)
      .send({ totalArea: '90' })
      .expect(400);

    expect(response.body.error.code).toBe('INVALID_FARM_AREAS');

    const ok = await request(server())
      .patch(`/api/v1/farms/${created.body.id}`)
      .send({ agriculturalArea: '50' })
      .expect(200);

    expect(ok.body).toMatchObject({
      totalArea: '100',
      agriculturalArea: '50',
      vegetationArea: '40'
    });
  });

  it('deletes a farm aggregate including related harvests and crops', async () => {
    const producerId = await createProducer();
    const created = await request(server())
      .post(`/api/v1/producers/${producerId}/farms`)
      .send(validFarmBody)
      .expect(201);

    const harvestId = randomUUID();
    const cropId = randomUUID();
    const client = createPersistenceClient(testDatabaseUrl);
    await client.harvest.create({
      data: {
        id: harvestId,
        farmId: created.body.id,
        label: 'Safra 2021',
        labelKey: 'safra 2021'
      }
    });
    await client.crop.create({
      data: {
        id: cropId,
        name: 'Soja',
        normalizedName: 'soja'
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
      .delete(`/api/v1/farms/${created.body.id}`)
      .expect(204);

    const verify = createPersistenceClient(testDatabaseUrl);
    expect(await verify.farm.count()).toBe(0);
    expect(await verify.harvest.count()).toBe(0);
    expect(await verify.harvestCrop.count()).toBe(0);
    expect(await verify.crop.count()).toBe(0);
    await disconnectPersistenceClient(verify);
  });

  it('exposes OpenAPI document including farm paths and decimal fields', async () => {
    const response = await request(server()).get('/openapi.json').expect(200);
    expect(response.body.paths['/api/v1/producers/{producerId}/farms']).toBeDefined();
    expect(response.body.paths['/api/v1/farms/{farmId}']).toBeDefined();

    const schemas = response.body.components.schemas;
    expect(schemas.CreateFarmRequestDto.properties.totalArea.type).toBe('string');
    expect(schemas.FarmResponseDto.properties.agriculturalArea.type).toBe('string');
  });
});

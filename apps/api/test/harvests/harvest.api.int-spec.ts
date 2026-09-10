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

describe('Harvest API (PostgreSQL)', () => {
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

  async function seedFarm(): Promise<string> {
    const client = createPersistenceClient(testDatabaseUrl);
    const producerId = randomUUID();
    const farmId = randomUUID();
    await client.producer.create({
      data: {
        id: producerId,
        document: String(Math.floor(10_000_000_000 + Math.random() * 89_999_999_999)),
        name: 'Maria Silva'
      }
    });
    await client.farm.create({
      data: {
        id: farmId,
        producerId,
        name: 'Fazenda Boa Vista',
        city: 'Ribeirão Preto',
        state: 'SP',
        ...toFarmAreaDecimals({
          totalArea: '100',
          agriculturalArea: '60',
          vegetationArea: '40'
        })
      }
    });
    await disconnectPersistenceClient(client);
    return farmId;
  }

  it('creates and lists harvests for a farm', async () => {
    const farmId = await seedFarm();

    const created = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .set('x-request-id', 'test-req-harvest-create')
      .send({ label: '  Safra  2021  ' })
      .expect(201);

    expect(created.headers.location).toBe(`/api/v1/harvests/${created.body.id}`);
    expect(created.headers['x-request-id']).toBe('test-req-harvest-create');
    expect(created.body).toMatchObject({
      farmId,
      label: 'Safra 2021',
      crops: []
    });

    const listed = await request(server())
      .get(`/api/v1/farms/${farmId}/harvests`)
      .expect(200);

    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].id).toBe(created.body.id);
  });

  it('returns 404 when creating a harvest for a missing farm', async () => {
    const response = await request(server())
      .post(`/api/v1/farms/${randomUUID()}/harvests`)
      .send({ label: 'Safra 2021' })
      .expect(404);

    expect(response.body.error.code).toBe('RESOURCE_NOT_FOUND');
  });

  it('gets, updates, and deletes a harvest', async () => {
    const farmId = await seedFarm();
    const created = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label: 'Safra 2021' })
      .expect(201);

    await request(server())
      .get(`/api/v1/harvests/${created.body.id}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe(created.body.id);
        expect(body.crops).toEqual([]);
      });

    const updated = await request(server())
      .patch(`/api/v1/harvests/${created.body.id}`)
      .send({ label: 'Safra 2021/22' })
      .expect(200);

    expect(updated.body.label).toBe('Safra 2021/22');

    await request(server())
      .delete(`/api/v1/harvests/${created.body.id}`)
      .expect(204);

    await request(server())
      .get(`/api/v1/harvests/${created.body.id}`)
      .expect(404);
  });

  it('rejects duplicate harvest labels on the same farm', async () => {
    const farmId = await seedFarm();
    await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label: 'Safra 2021' })
      .expect(201);

    const conflict = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label: '  safra   2021 ' })
      .expect(409);

    expect(conflict.body.error.code).toBe('HARVEST_ALREADY_EXISTS');
  });

  it('associates crops, rejects duplicates, and reuses across harvests', async () => {
    const farmId = await seedFarm();
    const first = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label: 'Safra 2021' })
      .expect(201);
    const second = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label: 'Safra 2022' })
      .expect(201);

    const crop = await request(server())
      .post(`/api/v1/harvests/${first.body.id}/crops`)
      .send({ name: '  Soja  ' })
      .expect(201);

    expect(crop.body.name).toBe('Soja');

    const duplicate = await request(server())
      .post(`/api/v1/harvests/${first.body.id}/crops`)
      .send({ name: 'soja' })
      .expect(409);
    expect(duplicate.body.error.code).toBe('HARVEST_CROP_ALREADY_EXISTS');

    const reused = await request(server())
      .post(`/api/v1/harvests/${second.body.id}/crops`)
      .send({ name: 'Soja' })
      .expect(201);
    expect(reused.body.id).toBe(crop.body.id);

    const listed = await request(server())
      .get(`/api/v1/harvests/${first.body.id}/crops`)
      .expect(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].id).toBe(crop.body.id);
  });

  it('disassociates a crop and cleans orphan catalog rows', async () => {
    const farmId = await seedFarm();
    const harvest = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label: 'Safra 2021' })
      .expect(201);
    const crop = await request(server())
      .post(`/api/v1/harvests/${harvest.body.id}/crops`)
      .send({ name: 'Milho' })
      .expect(201);

    await request(server())
      .delete(`/api/v1/harvests/${harvest.body.id}/crops/${crop.body.id}`)
      .expect(204);

    const client = createPersistenceClient(testDatabaseUrl);
    const remaining = await client.crop.count();
    await disconnectPersistenceClient(client);
    expect(remaining).toBe(0);
  });

  it('deletes a harvest and cleans orphan crops', async () => {
    const farmId = await seedFarm();
    const harvest = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label: 'Safra 2021' })
      .expect(201);
    await request(server())
      .post(`/api/v1/harvests/${harvest.body.id}/crops`)
      .send({ name: 'Algodão' })
      .expect(201);

    await request(server())
      .delete(`/api/v1/harvests/${harvest.body.id}`)
      .expect(204);

    const client = createPersistenceClient(testDatabaseUrl);
    expect(await client.harvest.count()).toBe(0);
    expect(await client.crop.count()).toBe(0);
    expect(await client.harvestCrop.count()).toBe(0);
    await disconnectPersistenceClient(client);
  });

  it('treats Café and Cafe as distinct crops', async () => {
    const farmId = await seedFarm();
    const harvest = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label: 'Safra 2021' })
      .expect(201);

    const cafeAccent = await request(server())
      .post(`/api/v1/harvests/${harvest.body.id}/crops`)
      .send({ name: 'Café' })
      .expect(201);
    const cafePlain = await request(server())
      .post(`/api/v1/harvests/${harvest.body.id}/crops`)
      .send({ name: 'Cafe' })
      .expect(201);

    expect(cafeAccent.body.id).not.toBe(cafePlain.body.id);

    const listed = await request(server())
      .get(`/api/v1/harvests/${harvest.body.id}/crops`)
      .expect(200);
    expect(listed.body).toHaveLength(2);
  });

  it('exposes OpenAPI document including harvest paths', async () => {
    const response = await request(server()).get('/openapi.json').expect(200);
    expect(response.body.paths['/api/v1/farms/{farmId}/harvests']).toBeDefined();
    expect(response.body.paths['/api/v1/harvests/{harvestId}']).toBeDefined();
    expect(
      response.body.paths['/api/v1/harvests/{harvestId}/crops']
    ).toBeDefined();
    expect(
      response.body.paths['/api/v1/harvests/{harvestId}/crops/{cropId}']
    ).toBeDefined();

    expect(
      response.body.paths['/api/v1/farms/{farmId}/harvests'].post.operationId
    ).toBe('createHarvest');
    expect(
      response.body.paths['/api/v1/farms/{farmId}/harvests'].get.operationId
    ).toBe('listFarmHarvests');
    expect(response.body.paths['/api/v1/harvests/{harvestId}'].get.operationId).toBe(
      'getHarvest'
    );
    expect(
      response.body.paths['/api/v1/harvests/{harvestId}'].patch.operationId
    ).toBe('updateHarvest');
    expect(
      response.body.paths['/api/v1/harvests/{harvestId}'].delete.operationId
    ).toBe('deleteHarvest');
    expect(
      response.body.paths['/api/v1/harvests/{harvestId}/crops'].post.operationId
    ).toBe('associateCrop');
    expect(
      response.body.paths['/api/v1/harvests/{harvestId}/crops'].get.operationId
    ).toBe('listHarvestCrops');
    expect(
      response.body.paths['/api/v1/harvests/{harvestId}/crops/{cropId}'].delete
        .operationId
    ).toBe('disassociateCrop');

    const farmHarvestPost =
      response.body.paths['/api/v1/farms/{farmId}/harvests'].post;
    const associatePost =
      response.body.paths['/api/v1/harvests/{harvestId}/crops'].post;
    expect(JSON.stringify(farmHarvestPost.responses['409'])).toMatch(
      /ApiErrorResponseDto/
    );
    expect(JSON.stringify(associatePost.responses['409'])).toMatch(
      /ApiErrorResponseDto/
    );
  });
});

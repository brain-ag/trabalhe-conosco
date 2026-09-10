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

describe('Dashboard API (PostgreSQL)', () => {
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

  async function createFarm(
    producerId: string,
    body: {
      name: string;
      city: string;
      state: string;
      totalArea: string;
      agriculturalArea: string;
      vegetationArea: string;
    }
  ): Promise<string> {
    const response = await request(server())
      .post(`/api/v1/producers/${producerId}/farms`)
      .send(body)
      .expect(201);
    return response.body.id as string;
  }

  async function createHarvest(farmId: string, label: string): Promise<string> {
    const response = await request(server())
      .post(`/api/v1/farms/${farmId}/harvests`)
      .send({ label })
      .expect(201);
    return response.body.id as string;
  }

  async function associateCrop(
    harvestId: string,
    name: string
  ): Promise<void> {
    await request(server())
      .post(`/api/v1/harvests/${harvestId}/crops`)
      .send({ name })
      .expect(201);
  }

  it('returns zero totals and empty distributions for an empty database', async () => {
    const response = await request(server())
      .get('/api/v1/dashboard')
      .set('x-request-id', 'test-req-dashboard-empty')
      .expect(200);

    expect(response.headers['x-request-id']).toBe('test-req-dashboard-empty');
    expect(response.body).toEqual({
      totals: {
        farms: 0,
        hectares: '0'
      },
      farmsByState: [],
      crops: [],
      landUse: {
        agriculturalArea: '0',
        vegetationArea: '0'
      }
    });
  });

  it('returns totals and groupings for populated farms, states, and crops', async () => {
    const producerId = await createProducer();

    const farmSp = await createFarm(producerId, {
      name: 'Fazenda SP',
      city: 'Ribeirão Preto',
      state: 'sp',
      totalArea: '100.50',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    });

    const farmMg = await createFarm(producerId, {
      name: 'Fazenda MG',
      city: 'Uberlândia',
      state: 'MG',
      totalArea: '50.5',
      agriculturalArea: '30',
      vegetationArea: '20.5'
    });

    await createFarm(producerId, {
      name: 'Fazenda SP 2',
      city: 'Campinas',
      state: 'SP',
      totalArea: '10',
      agriculturalArea: '7',
      vegetationArea: '3'
    });

    const harvestA = await createHarvest(farmSp, 'Safra 2021');
    const harvestB = await createHarvest(farmSp, 'Safra 2022');
    const harvestC = await createHarvest(farmMg, 'Safra 2021');

    await associateCrop(harvestA, 'Soja');
    await associateCrop(harvestB, 'Soja');
    await associateCrop(harvestB, 'Milho');
    await associateCrop(harvestC, 'Café');

    const response = await request(server()).get('/api/v1/dashboard').expect(200);

    expect(response.body.totals).toEqual({
      farms: 3,
      hectares: '161'
    });
    expect(response.body.landUse).toEqual({
      agriculturalArea: '97.25',
      vegetationArea: '63.75'
    });
    expect(response.body.farmsByState).toEqual([
      { state: 'MG', farms: 1 },
      { state: 'SP', farms: 2 }
    ]);
    expect(response.body.crops).toEqual([
      { crop: 'Café', occurrences: 1 },
      { crop: 'Milho', occurrences: 1 },
      { crop: 'Soja', occurrences: 2 }
    ]);
    expect(typeof response.body.totals.hectares).toBe('string');
    expect(typeof response.body.landUse.agriculturalArea).toBe('string');
    expect(typeof response.body.landUse.vegetationArea).toBe('string');
  });

  it('does not double-count farm hectares when harvests and crops exist', async () => {
    const producerId = await createProducer();
    const farmId = await createFarm(producerId, {
      name: 'Fazenda Unica',
      city: 'Londrina',
      state: 'PR',
      totalArea: '80.25',
      agriculturalArea: '50.10',
      vegetationArea: '30.15'
    });

    const harvest1 = await createHarvest(farmId, 'Safra A');
    const harvest2 = await createHarvest(farmId, 'Safra B');
    await associateCrop(harvest1, 'Soja');
    await associateCrop(harvest1, 'Milho');
    await associateCrop(harvest2, 'Soja');
    await associateCrop(harvest2, 'Trigo');

    const response = await request(server()).get('/api/v1/dashboard').expect(200);

    expect(response.body.totals).toEqual({
      farms: 1,
      hectares: '80.25'
    });
    expect(response.body.landUse).toEqual({
      agriculturalArea: '50.1',
      vegetationArea: '30.15'
    });
    expect(response.body.farmsByState).toEqual([{ state: 'PR', farms: 1 }]);
    expect(response.body.crops).toEqual([
      { crop: 'Milho', occurrences: 1 },
      { crop: 'Soja', occurrences: 2 },
      { crop: 'Trigo', occurrences: 1 }
    ]);
  });

  it('exposes OpenAPI document including dashboard path and schema', async () => {
    const response = await request(server()).get('/openapi.json').expect(200);

    expect(response.body.paths['/api/v1/dashboard']).toBeDefined();
    expect(response.body.paths['/api/v1/dashboard'].get.operationId).toBe(
      'getDashboard'
    );

    const okSchema =
      response.body.paths['/api/v1/dashboard'].get.responses['200'].content[
        'application/json'
      ].schema;
    expect(okSchema).toEqual({
      $ref: '#/components/schemas/DashboardResponseDto'
    });

    const dashboardSchema =
      response.body.components.schemas.DashboardResponseDto;
    const schemaText = JSON.stringify(dashboardSchema);
    expect(schemaText).toMatch(/totals/);
    expect(schemaText).toMatch(/farmsByState/);
    expect(schemaText).toMatch(/crops/);
    expect(schemaText).toMatch(/landUse/);

    expect(response.body.components.schemas.DashboardTotalsDto).toBeDefined();
    expect(response.body.components.schemas.LandUseDto).toBeDefined();
    expect(
      JSON.stringify(response.body.components.schemas.DashboardTotalsDto)
    ).toMatch(/hectares/);
  });
});

import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Prisma } from '@prisma/client';
import {
  createPersistenceClient,
  disconnectPersistenceClient,
  type PersistenceClient
} from '../../src/platform/persistence/create-persistence-client';
import {
  fromFarmAreaDecimals,
  toFarmAreaDecimals
} from '../../src/platform/persistence/decimal-hectare-mapper';

const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  'postgresql://agro_brain:local_only_change_me@localhost:5432/agro_brain_test';

function findRepoRoot(startDir: string): string {
  let current = startDir;

  while (!existsSync(path.join(current, 'prisma.config.ts'))) {
    const parent = path.dirname(current);
    if (parent === current) {
      throw new Error('Unable to locate repository root containing prisma.config.ts');
    }
    current = parent;
  }

  return current;
}

function migrateTestDatabase(): void {
  const repoRoot = findRepoRoot(process.cwd());

  execFileSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['prisma', 'migrate', 'deploy'],
    {
      cwd: repoRoot,
      env: {
        ...process.env,
        DATABASE_URL: testDatabaseUrl
      },
      stdio: 'pipe'
    }
  );
}

async function resetTables(client: PersistenceClient): Promise<void> {
  await client.$executeRawUnsafe(`
    TRUNCATE TABLE
      harvest_crops,
      harvests,
      crops,
      farms,
      producers
    RESTART IDENTITY CASCADE
  `);
}

describe('persistence schema (PostgreSQL)', () => {
  let client: PersistenceClient;

  beforeAll(() => {
    migrateTestDatabase();
    client = createPersistenceClient(testDatabaseUrl);
  });

  afterAll(async () => {
    await disconnectPersistenceClient(client);
  });

  beforeEach(async () => {
    await resetTables(client);
  });

  async function createProducer(document = '12345678901'): Promise<string> {
    const id = randomUUID();
    await client.producer.create({
      data: {
        id,
        document,
        name: 'Producer'
      }
    });
    return id;
  }

  async function createFarm(
    producerId: string,
    areas = { totalArea: '100', agriculturalArea: '60', vegetationArea: '40' }
  ): Promise<string> {
    const id = randomUUID();
    const decimals = toFarmAreaDecimals(areas);
    await client.farm.create({
      data: {
        id,
        producerId,
        name: 'Farm',
        city: 'City',
        state: 'SP',
        ...decimals
      }
    });
    return id;
  }

  async function createHarvest(farmId: string, labelKey = 'safra-2021'): Promise<string> {
    const id = randomUUID();
    await client.harvest.create({
      data: {
        id,
        farmId,
        label: 'Safra 2021',
        labelKey
      }
    });
    return id;
  }

  async function createCrop(
    normalizedName = 'soja',
    name = 'Soja'
  ): Promise<string> {
    const id = randomUUID();
    await client.crop.create({
      data: {
        id,
        name,
        normalizedName
      }
    });
    return id;
  }

  it('applies migrations and exposes custom CHECK constraints', async () => {
    const rows = await client.$queryRaw<Array<{ conname: string }>>`
      SELECT conname
      FROM pg_constraint
      WHERE contype = 'c'
        AND conname IN (
          'producers_document_digits_check',
          'farms_areas_non_negative_check',
          'farms_area_allocation_check',
          'farms_areas_finite_check',
          'crops_normalized_name_not_blank_check'
        )
      ORDER BY conname
    `;

    expect(rows.map((row) => row.conname)).toEqual([
      'crops_normalized_name_not_blank_check',
      'farms_area_allocation_check',
      'farms_areas_finite_check',
      'farms_areas_non_negative_check',
      'producers_document_digits_check'
    ]);
  });

  it('persists farm areas as NUMERIC without typmod and exposes string hectares', async () => {
    const producerId = await createProducer();
    const farmId = await createFarm(producerId, {
      totalArea: '100.50',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    });

    const farm = await client.farm.findUniqueOrThrow({ where: { id: farmId } });
    expect(fromFarmAreaDecimals(farm)).toEqual({
      totalArea: '100.5',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    });

    const typmods = await client.$queryRaw<Array<{ column_name: string; data_type: string; numeric_precision: number | null; numeric_scale: number | null }>>`
      SELECT column_name, data_type, numeric_precision, numeric_scale
      FROM information_schema.columns
      WHERE table_name = 'farms'
        AND column_name IN ('total_area', 'agricultural_area', 'vegetation_area')
      ORDER BY column_name
    `;

    for (const column of typmods) {
      expect(column.data_type).toBe('numeric');
      expect(column.numeric_precision).toBeNull();
      expect(column.numeric_scale).toBeNull();
    }
  });

  it('rejects duplicate producer documents', async () => {
    await createProducer('39053344705');

    await expect(
      createProducer('39053344705')
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
  });

  it('rejects producer documents with invalid length at the database', async () => {
    await expect(
      client.producer.create({
        data: {
          id: randomUUID(),
          document: '1234567890',
          name: 'Invalid'
        }
      })
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
  });

  it('rejects negative farm areas', async () => {
    const producerId = await createProducer();

    await expect(
      client.farm.create({
        data: {
          id: randomUUID(),
          producerId,
          name: 'Farm',
          city: 'City',
          state: 'SP',
          totalArea: new Prisma.Decimal(10),
          agriculturalArea: new Prisma.Decimal(-1),
          vegetationArea: new Prisma.Decimal(0)
        }
      })
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
  });

  it('rejects area allocation above total and accepts equality', async () => {
    const producerId = await createProducer();

    await expect(
      createFarm(producerId, {
        totalArea: '100',
        agriculturalArea: '70',
        vegetationArea: '40'
      })
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);

    const farmId = await createFarm(producerId, {
      totalArea: '100',
      agriculturalArea: '60',
      vegetationArea: '40'
    });
    expect(farmId).toBeTruthy();
  });

  it('rejects non-finite numeric area values via SQL', async () => {
    const producerId = await createProducer();

    await expect(
      client.$executeRawUnsafe(
        `INSERT INTO farms (
          id, producer_id, name, city, state,
          total_area, agricultural_area, vegetation_area, created_at, updated_at
        ) VALUES (
          $1, $2, 'Farm', 'City', 'SP',
          'NaN'::numeric, 0, 0, NOW(), NOW()
        )`,
        randomUUID(),
        producerId
      )
    ).rejects.toThrow();
  });

  it('enforces harvest uniqueness per farm label_key and crop normalized_name', async () => {
    const producerId = await createProducer();
    const farmId = await createFarm(producerId);
    await createHarvest(farmId, 'safra-2021');

    await expect(createHarvest(farmId, 'safra-2021')).rejects.toBeInstanceOf(
      Prisma.PrismaClientKnownRequestError
    );

    await createCrop('soja', 'Soja');
    await expect(createCrop('soja', 'Soja')).rejects.toBeInstanceOf(
      Prisma.PrismaClientKnownRequestError
    );
  });

  it('enforces harvest-crop uniqueness and allows same crop on different harvests', async () => {
    const producerId = await createProducer();
    const farmId = await createFarm(producerId);
    const harvestA = await createHarvest(farmId, 'safra-2021');
    const harvestB = await createHarvest(farmId, 'safra-2022');
    const cropId = await createCrop('milho', 'Milho');

    await client.harvestCrop.create({
      data: { harvestId: harvestA, cropId }
    });

    await expect(
      client.harvestCrop.create({
        data: { harvestId: harvestA, cropId }
      })
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);

    await client.harvestCrop.create({
      data: { harvestId: harvestB, cropId }
    });
  });

  it('keeps foreign keys restrictive on direct parent deletes', async () => {
    const producerId = await createProducer();
    const farmId = await createFarm(producerId);
    const harvestId = await createHarvest(farmId);
    const cropId = await createCrop();
    await client.harvestCrop.create({
      data: { harvestId, cropId }
    });

    await expect(client.producer.delete({ where: { id: producerId } })).rejects.toBeInstanceOf(
      Prisma.PrismaClientKnownRequestError
    );
    await expect(client.farm.delete({ where: { id: farmId } })).rejects.toBeInstanceOf(
      Prisma.PrismaClientKnownRequestError
    );
    await expect(client.harvest.delete({ where: { id: harvestId } })).rejects.toBeInstanceOf(
      Prisma.PrismaClientKnownRequestError
    );
    await expect(client.crop.delete({ where: { id: cropId } })).rejects.toBeInstanceOf(
      Prisma.PrismaClientKnownRequestError
    );
  });

  it('rolls back a failed multi-step transaction', async () => {
    const producerId = await createProducer('11144477735');

    await expect(
      client.$transaction(async (tx) => {
        await tx.farm.create({
          data: {
            id: randomUUID(),
            producerId,
            name: 'Tx Farm',
            city: 'City',
            state: 'SP',
            ...toFarmAreaDecimals({
              totalArea: '50',
              agriculturalArea: '20',
              vegetationArea: '10'
            })
          }
        });

        await tx.producer.create({
          data: {
            id: randomUUID(),
            document: '11144477735',
            name: 'Duplicate'
          }
        });
      })
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);

    const farms = await client.farm.count({ where: { producerId } });
    expect(farms).toBe(0);
  });

  it('supports the main relational graph after migrate deploy', async () => {
    const producerId = await createProducer('52998224725');
    const farmId = await createFarm(producerId);
    const harvestId = await createHarvest(farmId);
    const cropId = await createCrop('cafe', 'Café');
    await client.harvestCrop.create({
      data: { harvestId, cropId }
    });

    const graph = await client.producer.findUniqueOrThrow({
      where: { id: producerId },
      include: {
        farms: {
          include: {
            harvests: {
              include: {
                crops: {
                  include: { crop: true }
                }
              }
            }
          }
        }
      }
    });

    expect(graph.farms).toHaveLength(1);
    expect(graph.farms[0]?.harvests).toHaveLength(1);
    expect(graph.farms[0]?.harvests[0]?.crops[0]?.crop.normalizedName).toBe('cafe');
  });
});

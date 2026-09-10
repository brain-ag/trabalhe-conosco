import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ApplicationError } from '../../src/platform/errors/application.error';
import {
  createPersistenceClient,
  disconnectPersistenceClient,
  type PersistenceClient
} from '../../src/platform/persistence/create-persistence-client';
import { removeHarvestsWithCropCleanup } from '../../src/platform/persistence/crop-cleanup';
import { toFarmAreaDecimals } from '../../src/platform/persistence/decimal-hectare-mapper';
import { PrismaService } from '../../src/platform/persistence/prisma.service';
import { PrismaFarmRepository } from '../../src/farms/infrastructure/persistence/prisma-farm.repository';
import { PrismaHarvestRepository } from '../../src/harvests/infrastructure/persistence/prisma-harvest.repository';
import { prepareCropName } from '../../src/harvests/domain/crop';
import { PrismaProducerRepository } from '../../src/producers/infrastructure/persistence/prisma-producer.repository';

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

describe('Harvest concurrency persistence (PostgreSQL)', () => {
  let client: PersistenceClient;
  let harvests: PrismaHarvestRepository;
  let farms: PrismaFarmRepository;
  let producers: PrismaProducerRepository;

  beforeAll(() => {
    process.env.DATABASE_URL = testDatabaseUrl;
    execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
      cwd: findRepoRoot(process.cwd()),
      env: { ...process.env, DATABASE_URL: testDatabaseUrl },
      stdio: 'pipe'
    });
    client = createPersistenceClient(testDatabaseUrl);
    const prisma = client as unknown as PrismaService;
    harvests = new PrismaHarvestRepository(prisma);
    farms = new PrismaFarmRepository(prisma);
    producers = new PrismaProducerRepository(prisma);
  });

  afterAll(async () => {
    await disconnectPersistenceClient(client);
  });

  beforeEach(async () => {
    await client.$executeRawUnsafe(`
      TRUNCATE TABLE harvest_crops, harvests, crops, farms, producers RESTART IDENTITY CASCADE
    `);
  });

  async function seedHarvest(): Promise<{
    producerId: string;
    farmId: string;
    harvestId: string;
  }> {
    const producerId = randomUUID();
    const farmId = randomUUID();
    const harvestId = randomUUID();

    await client.producer.create({
      data: {
        id: producerId,
        document: '39053344705',
        name: 'Maria Silva'
      }
    });
    await client.farm.create({
      data: {
        id: farmId,
        producerId,
        name: 'Fazenda',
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

    return { producerId, farmId, harvestId };
  }

  it('serializes concurrent equivalent crop associations', async () => {
    const { harvestId } = await seedHarvest();
    const prepared = prepareCropName('Soja');

    const results = await Promise.allSettled([
      harvests.associateCrop({
        harvestId,
        cropId: randomUUID(),
        displayName: prepared.displayName,
        normalizedName: prepared.normalizedName
      }),
      harvests.associateCrop({
        harvestId,
        cropId: randomUUID(),
        displayName: prepared.displayName,
        normalizedName: prepared.normalizedName
      })
    ]);

    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(
      ApplicationError
    );
    expect(
      ((rejected[0] as PromiseRejectedResult).reason as ApplicationError).code
    ).toBe('HARVEST_CROP_ALREADY_EXISTS');

    expect(await client.harvestCrop.count()).toBe(1);
    expect(await client.crop.count()).toBe(1);
  });

  it('keeps integrity when orphan cleanup races with association', async () => {
    const { harvestId } = await seedHarvest();
    const prepared = prepareCropName('Milho');
    const crop = await harvests.associateCrop({
      harvestId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });

    await Promise.allSettled([
      harvests.disassociateCrop(harvestId, crop.id),
      harvests.associateCrop({
        harvestId,
        cropId: randomUUID(),
        displayName: prepared.displayName,
        normalizedName: prepared.normalizedName
      })
    ]);

    const linkCount = await client.harvestCrop.count();
    const cropCount = await client.crop.count();

    expect([0, 1]).toContain(linkCount);
    expect(cropCount).toBe(linkCount);
  });

  it('deletes farm aggregates with descendants and orphan crops', async () => {
    const { farmId, harvestId } = await seedHarvest();
    const prepared = prepareCropName('Soja');
    await harvests.associateCrop({
      harvestId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });

    await farms.delete(farmId);

    expect(await client.farm.count()).toBe(0);
    expect(await client.harvest.count()).toBe(0);
    expect(await client.harvestCrop.count()).toBe(0);
    expect(await client.crop.count()).toBe(0);
  });

  it('deletes producer aggregates with descendants and orphan crops', async () => {
    const { producerId, harvestId } = await seedHarvest();
    const prepared = prepareCropName('Café');
    await harvests.associateCrop({
      harvestId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });

    await producers.delete(producerId);

    expect(await client.producer.count()).toBe(0);
    expect(await client.farm.count()).toBe(0);
    expect(await client.harvest.count()).toBe(0);
    expect(await client.harvestCrop.count()).toBe(0);
    expect(await client.crop.count()).toBe(0);
  });

  it('retains a shared crop when one harvest is deleted', async () => {
    const { farmId, harvestId: harvestOneId } = await seedHarvest();
    const harvestTwoId = randomUUID();
    await client.harvest.create({
      data: {
        id: harvestTwoId,
        farmId,
        label: 'Safra 2022',
        labelKey: 'safra 2022'
      }
    });

    const prepared = prepareCropName('Soja');
    const crop = await harvests.associateCrop({
      harvestId: harvestOneId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });
    await harvests.associateCrop({
      harvestId: harvestTwoId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });

    await harvests.delete(harvestOneId);

    expect(await client.harvest.findUnique({ where: { id: harvestOneId } })).toBeNull();
    expect(await client.crop.findUnique({ where: { id: crop.id } })).not.toBeNull();
    expect(
      await client.harvestCrop.findUnique({
        where: {
          harvestId_cropId: { harvestId: harvestTwoId, cropId: crop.id }
        }
      })
    ).not.toBeNull();
  });

  it('retains a shared crop when one farm aggregate is deleted', async () => {
    const { producerId, farmId: farmOneId, harvestId: harvestOneId } =
      await seedHarvest();
    const farmTwoId = randomUUID();
    const harvestTwoId = randomUUID();

    await client.farm.create({
      data: {
        id: farmTwoId,
        producerId,
        name: 'Outra Fazenda',
        city: 'City',
        state: 'SP',
        ...toFarmAreaDecimals({
          totalArea: '20',
          agriculturalArea: '10',
          vegetationArea: '10'
        })
      }
    });
    await client.harvest.create({
      data: {
        id: harvestTwoId,
        farmId: farmTwoId,
        label: 'Safra 2022',
        labelKey: 'safra 2022'
      }
    });

    const prepared = prepareCropName('Milho');
    const crop = await harvests.associateCrop({
      harvestId: harvestOneId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });
    await harvests.associateCrop({
      harvestId: harvestTwoId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });

    await farms.delete(farmOneId);

    expect(await client.farm.findUnique({ where: { id: farmOneId } })).toBeNull();
    expect(await client.farm.findUnique({ where: { id: farmTwoId } })).not.toBeNull();
    expect(await client.crop.findUnique({ where: { id: crop.id } })).not.toBeNull();
    expect(
      await client.harvestCrop.findUnique({
        where: {
          harvestId_cropId: { harvestId: harvestTwoId, cropId: crop.id }
        }
      })
    ).not.toBeNull();
  });

  it('rolls back farm aggregate deletion when the transaction fails mid-way', async () => {
    const { farmId, harvestId } = await seedHarvest();
    const prepared = prepareCropName('Trigo');
    const crop = await harvests.associateCrop({
      harvestId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });

    await expect(
      client.$transaction(async (tx) => {
        await removeHarvestsWithCropCleanup(tx, [harvestId]);
        throw new Error('forced farm aggregate rollback');
      })
    ).rejects.toThrow('forced farm aggregate rollback');

    expect(await client.farm.findUnique({ where: { id: farmId } })).not.toBeNull();
    expect(await client.harvest.findUnique({ where: { id: harvestId } })).not.toBeNull();
    expect(await client.crop.findUnique({ where: { id: crop.id } })).not.toBeNull();
    expect(
      await client.harvestCrop.findUnique({
        where: {
          harvestId_cropId: { harvestId, cropId: crop.id }
        }
      })
    ).not.toBeNull();
  });
});

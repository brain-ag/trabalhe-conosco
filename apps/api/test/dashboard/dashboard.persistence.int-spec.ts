import { randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  createPersistenceClient,
  disconnectPersistenceClient,
  type PersistenceClient
} from '../../src/platform/persistence/create-persistence-client';
import {
  fromFarmAreaDecimals,
  toFarmAreaDecimals
} from '../../src/platform/persistence/decimal-hectare-mapper';
import { PrismaDashboardRepository } from '../../src/dashboard/infrastructure/persistence/prisma-dashboard.repository';
import { PrismaService } from '../../src/platform/persistence/prisma.service';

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

describe('Dashboard aggregates (PostgreSQL)', () => {
  let client: PersistenceClient;
  let prisma: PrismaService;
  let repository: PrismaDashboardRepository;

  beforeAll(() => {
    process.env.DATABASE_URL = testDatabaseUrl;
    execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
      cwd: findRepoRoot(process.cwd()),
      env: { ...process.env, DATABASE_URL: testDatabaseUrl },
      stdio: 'pipe'
    });
  });

  beforeEach(async () => {
    client = createPersistenceClient(testDatabaseUrl);
    await resetTables(client);
    prisma = new PrismaService();
    repository = new PrismaDashboardRepository(prisma);
  });

  afterEach(async () => {
    await disconnectPersistenceClient(client);
    await prisma.$disconnect();
  });

  it('returns zeros and empty arrays when there are no rows', async () => {
    const snapshot = await repository.getSnapshot();

    expect(snapshot).toEqual({
      totals: { farms: 0, hectares: '0' },
      farmsByState: [],
      crops: [],
      landUse: { agriculturalArea: '0', vegetationArea: '0' }
    });
  });

  it('sums farm hectares once even when multiple harvest_crops join paths exist', async () => {
    const producerId = randomUUID();
    const farmId = randomUUID();
    const harvestA = randomUUID();
    const harvestB = randomUUID();
    const cropSoja = randomUUID();
    const cropMilho = randomUUID();

    await client.producer.create({
      data: {
        id: producerId,
        document: '39053344705',
        name: 'Produtor Dashboard'
      }
    });

    const areas = toFarmAreaDecimals({
      totalArea: '100.5',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    });

    await client.farm.create({
      data: {
        id: farmId,
        producerId,
        name: 'Fazenda Join Trap',
        city: 'Ribeirão Preto',
        state: 'SP',
        ...areas
      }
    });

    await client.harvest.createMany({
      data: [
        {
          id: harvestA,
          farmId,
          label: 'Safra 2021',
          labelKey: 'safra 2021'
        },
        {
          id: harvestB,
          farmId,
          label: 'Safra 2022',
          labelKey: 'safra 2022'
        }
      ]
    });

    await client.crop.createMany({
      data: [
        {
          id: cropSoja,
          name: 'Soja',
          normalizedName: 'soja'
        },
        {
          id: cropMilho,
          name: 'Milho',
          normalizedName: 'milho'
        }
      ]
    });

    await client.harvestCrop.createMany({
      data: [
        { harvestId: harvestA, cropId: cropSoja },
        { harvestId: harvestA, cropId: cropMilho },
        { harvestId: harvestB, cropId: cropSoja },
        { harvestId: harvestB, cropId: cropMilho }
      ]
    });

    // Naive join would inflate SUM(total_area) by harvest_crop cardinality (4x).
    const naiveJoin = await client.$queryRaw<Array<{ hectares: unknown }>>`
      SELECT SUM(f.total_area) AS hectares
      FROM farms f
      INNER JOIN harvests h ON h.farm_id = f.id
      INNER JOIN harvest_crops hc ON hc.harvest_id = h.id
    `;

    const snapshot = await repository.getSnapshot();
    const persistedAreas = fromFarmAreaDecimals(areas);

    expect(String(naiveJoin[0]?.hectares)).not.toBe(persistedAreas.totalArea);
    expect(snapshot.totals).toEqual({
      farms: 1,
      hectares: persistedAreas.totalArea
    });
    expect(snapshot.landUse).toEqual({
      agriculturalArea: persistedAreas.agriculturalArea,
      vegetationArea: persistedAreas.vegetationArea
    });
    expect(snapshot.crops).toEqual([
      { crop: 'Milho', occurrences: 2 },
      { crop: 'Soja', occurrences: 2 }
    ]);
  });
});

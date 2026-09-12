#!/usr/bin/env node
/**
 * Demonstrative seed for local dashboard exploration.
 *
 * Usage (from repo root, with DATABASE_URL set):
 *   npm run prisma:seed
 *   SEED_FORCE=1 npm run prisma:seed   # truncate domain tables, then reseed
 *
 * Idempotent by default: skips when any known demo producer document already exists.
 */
import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, Prisma } from '@prisma/client';

const FORCE = process.env.SEED_FORCE === '1';

/** Known valid CPF/CNPJ digits used as seed markers (and in repo tests). */
const DEMO_DOCUMENTS = [
  '39053344705',
  '11144477735',
  '11222333000181'
];

function normalizeComparableKey(value) {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('und');
}

function area(totalArea, agriculturalArea, vegetationArea) {
  return {
    totalArea: new Prisma.Decimal(totalArea),
    agriculturalArea: new Prisma.Decimal(agriculturalArea),
    vegetationArea: new Prisma.Decimal(vegetationArea)
  };
}

/**
 * @typedef {{ name: string, city: string, state: string, totalArea: string, agriculturalArea: string, vegetationArea: string, harvests: Array<{ label: string, crops: string[] }> }} DemoFarm
 * @typedef {{ document: string, name: string, farms: DemoFarm[] }} DemoProducer
 */

/** @type {DemoProducer[]} */
const DEMO_PRODUCERS = [
  {
    document: '39053344705',
    name: 'Maria Silva',
    farms: [
      {
        name: 'Fazenda Santa Rita',
        city: 'Ribeirão Preto',
        state: 'SP',
        totalArea: '100.50',
        agriculturalArea: '60.25',
        vegetationArea: '40.25',
        harvests: [
          { label: 'Safra 2021', crops: ['Soja'] },
          { label: 'Safra 2022', crops: ['Soja', 'Milho'] }
        ]
      },
      {
        name: 'Sítio Campinas',
        city: 'Campinas',
        state: 'SP',
        totalArea: '10',
        agriculturalArea: '7',
        vegetationArea: '3',
        harvests: [{ label: 'Safra 2023', crops: ['Milho'] }]
      }
    ]
  },
  {
    document: '11144477735',
    name: 'João Oliveira',
    farms: [
      {
        name: 'Fazenda Cerrado Mineiro',
        city: 'Uberlândia',
        state: 'MG',
        totalArea: '50.5',
        agriculturalArea: '30',
        vegetationArea: '20.5',
        harvests: [{ label: 'Safra 2021', crops: ['Café'] }]
      },
      {
        name: 'Fazenda Rio Verde',
        city: 'Rio Verde',
        state: 'GO',
        totalArea: '220',
        agriculturalArea: '150',
        vegetationArea: '50',
        harvests: [
          { label: 'Safra 2022', crops: ['Soja', 'Milho'] },
          { label: 'Safra 2023', crops: ['Soja'] }
        ]
      }
    ]
  },
  {
    document: '11222333000181',
    name: 'Agro Norte LTDA',
    farms: [
      {
        name: 'Fazenda Pantanal Norte',
        city: 'Sorriso',
        state: 'MT',
        totalArea: '480.75',
        agriculturalArea: '320.50',
        vegetationArea: '120.25',
        harvests: [
          { label: 'Safra 2022', crops: ['Soja', 'Algodão'] },
          { label: 'Safra 2023', crops: ['Milho', 'Algodão'] }
        ]
      },
      {
        name: 'Fazenda Campos Gerais',
        city: 'Londrina',
        state: 'PR',
        totalArea: '85.25',
        agriculturalArea: '55.10',
        vegetationArea: '25.15',
        harvests: [{ label: 'Safra 2023', crops: ['Soja', 'Milho'] }]
      },
      {
        name: 'Fazenda Recôncavo',
        city: 'Feira de Santana',
        state: 'BA',
        totalArea: '140',
        agriculturalArea: '90',
        vegetationArea: '35',
        harvests: [{ label: 'Safra 2023', crops: ['Cana-de-açúcar'] }]
      }
    ]
  }
];

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to run the demonstrative seed');
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: databaseUrl })
  });

  try {
    if (FORCE) {
      await prisma.$executeRawUnsafe(`
        TRUNCATE TABLE
          harvest_crops,
          harvests,
          crops,
          farms,
          producers
        RESTART IDENTITY CASCADE
      `);
      process.stdout.write('SEED_FORCE=1: truncated domain tables.\n');
    } else {
      const existing = await prisma.producer.count({
        where: { document: { in: DEMO_DOCUMENTS } }
      });
      if (existing > 0) {
        process.stdout.write(
          `Demo data already present (${existing} producer(s)). Skipping.\n` +
            'Use SEED_FORCE=1 npm run prisma:seed to truncate and reseed.\n'
        );
        return;
      }
    }

    /** @type {Map<string, string>} */
    const cropIdsByKey = new Map();

    for (const producer of DEMO_PRODUCERS) {
      const producerId = randomUUID();
      await prisma.producer.create({
        data: {
          id: producerId,
          document: producer.document,
          name: producer.name
        }
      });

      for (const farm of producer.farms) {
        const farmId = randomUUID();
        await prisma.farm.create({
          data: {
            id: farmId,
            producerId,
            name: farm.name,
            city: farm.city,
            state: farm.state.toUpperCase(),
            ...area(farm.totalArea, farm.agriculturalArea, farm.vegetationArea)
          }
        });

        for (const harvest of farm.harvests) {
          const harvestId = randomUUID();
          const label = harvest.label.normalize('NFC').trim().replace(/\s+/g, ' ');
          await prisma.harvest.create({
            data: {
              id: harvestId,
              farmId,
              label,
              labelKey: normalizeComparableKey(label)
            }
          });

          for (const cropName of harvest.crops) {
            const name = cropName.normalize('NFC').trim().replace(/\s+/g, ' ');
            const normalizedName = normalizeComparableKey(name);
            let cropId = cropIdsByKey.get(normalizedName);
            if (!cropId) {
              cropId = randomUUID();
              await prisma.crop.create({
                data: { id: cropId, name, normalizedName }
              });
              cropIdsByKey.set(normalizedName, cropId);
            }
            await prisma.harvestCrop.create({
              data: { harvestId, cropId }
            });
          }
        }
      }
    }

    const farms = await prisma.farm.count();
    const crops = await prisma.crop.count();
    process.stdout.write(
      `Seeded ${DEMO_PRODUCERS.length} producers, ${farms} farms, ${crops} crops.\n` +
        'Open the dashboard at / to explore the demo aggregates.\n'
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

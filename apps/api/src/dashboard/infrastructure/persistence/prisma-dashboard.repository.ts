import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { fromPersistenceDecimal } from '../../../platform/persistence/decimal-hectare-mapper';
import { PrismaService } from '../../../platform/persistence/prisma.service';
import {
  DashboardRepository,
  DashboardSnapshot
} from '../../application/dashboard.repository';

function decimalSumToString(value: Prisma.Decimal | null): string {
  if (value === null) {
    return '0';
  }
  return fromPersistenceDecimal(value);
}

@Injectable()
export class PrismaDashboardRepository implements DashboardRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getSnapshot(): Promise<DashboardSnapshot> {
    return this.prisma.$transaction(async (tx) => {
      const [farmAgg, farmsByState, cropGroups] = await Promise.all([
        tx.farm.aggregate({
          _count: { _all: true },
          _sum: {
            totalArea: true,
            agriculturalArea: true,
            vegetationArea: true
          }
        }),
        tx.farm.groupBy({
          by: ['state'],
          _count: { _all: true },
          orderBy: { state: 'asc' }
        }),
        tx.harvestCrop.groupBy({
          by: ['cropId'],
          _count: { _all: true }
        })
      ]);

      const cropIds = cropGroups.map((row) => row.cropId);
      const cropRows =
        cropIds.length === 0
          ? []
          : await tx.crop.findMany({
              where: { id: { in: cropIds } },
              select: { id: true, name: true }
            });

      const cropNameById = new Map(cropRows.map((row) => [row.id, row.name]));

      const crops = cropGroups
        .map((row) => ({
          crop: cropNameById.get(row.cropId) ?? row.cropId,
          occurrences: row._count._all
        }))
        .sort((a, b) => a.crop.localeCompare(b.crop, 'en'));

      return {
        totals: {
          farms: farmAgg._count._all,
          hectares: decimalSumToString(farmAgg._sum.totalArea)
        },
        farmsByState: farmsByState.map((row) => ({
          state: row.state,
          farms: row._count._all
        })),
        crops,
        landUse: {
          agriculturalArea: decimalSumToString(farmAgg._sum.agriculturalArea),
          vegetationArea: decimalSumToString(farmAgg._sum.vegetationArea)
        }
      };
    });
  }
}

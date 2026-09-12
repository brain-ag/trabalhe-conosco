import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApplicationError } from '../../../platform/errors/application.error';
import { removeHarvestsWithCropCleanup } from '../../../platform/persistence/crop-cleanup';
import {
  fromFarmAreaDecimals,
  toFarmAreaDecimals,
  toPersistenceDecimal
} from '../../../platform/persistence/decimal-hectare-mapper';
import { PrismaService } from '../../../platform/persistence/prisma.service';
import { Farm } from '../../domain/farm';
import {
  CreateFarmData,
  FarmRepository,
  UpdateFarmData
} from '../../application/farm.repository';

interface FarmRecord {
  id: string;
  producerId: string;
  name: string;
  city: string;
  state: string;
  totalArea: Prisma.Decimal;
  agriculturalArea: Prisma.Decimal;
  vegetationArea: Prisma.Decimal;
  createdAt: Date;
  updatedAt: Date;
}

type FarmRecordWithHarvestCrops = FarmRecord & {
  harvests: {
    crops: { crop: { name: string } }[];
  }[];
};

@Injectable()
export class PrismaFarmRepository implements FarmRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateFarmData): Promise<Farm> {
    try {
      const created = await this.prisma.farm.create({
        data: {
          id: data.id,
          producerId: data.producerId,
          name: data.name,
          city: data.city,
          state: data.state,
          ...toFarmAreaDecimals({
            totalArea: data.totalArea,
            agriculturalArea: data.agriculturalArea,
            vegetationArea: data.vegetationArea
          })
        }
      });
      return this.map(created, []);
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  async findById(id: string): Promise<Farm | null> {
    const found = await this.prisma.farm.findUnique({
      where: { id },
      include: this.harvestCropsInclude()
    });
    return found ? this.mapWithCrops(found) : null;
  }

  async listByProducerId(producerId: string): Promise<Farm[]> {
    const items = await this.prisma.farm.findMany({
      where: { producerId },
      orderBy: { createdAt: 'asc' },
      include: this.harvestCropsInclude()
    });
    return items.map((item) => this.mapWithCrops(item));
  }

  async update(id: string, data: UpdateFarmData): Promise<Farm> {
    try {
      const updated = await this.prisma.farm.update({
        where: { id },
        data: {
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.city !== undefined ? { city: data.city } : {}),
          ...(data.state !== undefined ? { state: data.state } : {}),
          ...(data.totalArea !== undefined
            ? { totalArea: toPersistenceDecimal(data.totalArea) }
            : {}),
          ...(data.agriculturalArea !== undefined
            ? { agriculturalArea: toPersistenceDecimal(data.agriculturalArea) }
            : {}),
          ...(data.vegetationArea !== undefined
            ? { vegetationArea: toPersistenceDecimal(data.vegetationArea) }
            : {})
        },
        include: this.harvestCropsInclude()
      });
      return this.mapWithCrops(updated);
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const harvests = await tx.harvest.findMany({
          where: { farmId: id },
          select: { id: true }
        });
        await removeHarvestsWithCropCleanup(
          tx,
          harvests.map((harvest) => harvest.id)
        );
        await tx.farm.delete({ where: { id } });
      });
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  async producerExists(producerId: string): Promise<boolean> {
    const found = await this.prisma.producer.findUnique({
      where: { id: producerId },
      select: { id: true }
    });
    return found !== null;
  }

  private harvestCropsInclude() {
    return {
      harvests: {
        select: {
          crops: {
            select: {
              crop: {
                select: { name: true }
              }
            }
          }
        }
      }
    } as const;
  }

  private mapWithCrops(record: FarmRecordWithHarvestCrops): Farm {
    return this.map(record, this.distinctCropNames(record.harvests));
  }

  private distinctCropNames(
    harvests: FarmRecordWithHarvestCrops['harvests']
  ): string[] {
    const names = new Set<string>();
    for (const harvest of harvests) {
      for (const link of harvest.crops) {
        names.add(link.crop.name);
      }
    }
    return [...names].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }

  private map(record: FarmRecord, crops: string[]): Farm {
    const areas = fromFarmAreaDecimals({
      totalArea: record.totalArea,
      agriculturalArea: record.agriculturalArea,
      vegetationArea: record.vegetationArea
    });

    return {
      id: record.id,
      producerId: record.producerId,
      name: record.name,
      city: record.city,
      state: record.state,
      totalArea: areas.totalArea,
      agriculturalArea: areas.agriculturalArea,
      vegetationArea: areas.vegetationArea,
      crops,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt
    };
  }

  private rethrowKnown(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new ApplicationError('RESOURCE_NOT_FOUND', 'Farm not found');
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    ) {
      throw new ApplicationError(
        'RESOURCE_CONFLICT',
        'Farm cannot be modified while related records conflict'
      );
    }

    throw error;
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApplicationError } from '../../../platform/errors/application.error';
import {
  deleteOrphanCrops,
  lockCropRowByNormalizedName,
  lockCropRowsByIds,
  removeHarvestsWithCropCleanup
} from '../../../platform/persistence/crop-cleanup';
import { PrismaService } from '../../../platform/persistence/prisma.service';
import { Crop } from '../../domain/crop';
import { Harvest } from '../../domain/harvest';
import {
  AssociateCropData,
  CreateHarvestData,
  HarvestRepository,
  UpdateHarvestData
} from '../../application/harvest.repository';

interface CropRecord {
  id: string;
  name: string;
  normalizedName: string;
  createdAt: Date;
  updatedAt: Date;
}

interface HarvestWithCrops {
  id: string;
  farmId: string;
  label: string;
  labelKey: string;
  createdAt: Date;
  updatedAt: Date;
  crops: { crop: CropRecord }[];
}

@Injectable()
export class PrismaHarvestRepository implements HarvestRepository {
  constructor(private readonly prisma: PrismaService) {}

  async farmExists(farmId: string): Promise<boolean> {
    const found = await this.prisma.farm.findUnique({
      where: { id: farmId },
      select: { id: true }
    });
    return found !== null;
  }

  async create(data: CreateHarvestData): Promise<Harvest> {
    try {
      const created = await this.prisma.harvest.create({
        data: {
          id: data.id,
          farmId: data.farmId,
          label: data.label,
          labelKey: data.labelKey
        },
        include: this.cropsInclude()
      });
      return this.mapHarvest(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ApplicationError(
          'HARVEST_ALREADY_EXISTS',
          'A harvest with this label already exists for the farm'
        );
      }
      this.rethrowKnown(error);
    }
  }

  async findById(id: string): Promise<Harvest | null> {
    const found = await this.prisma.harvest.findUnique({
      where: { id },
      include: this.cropsInclude()
    });
    return found ? this.mapHarvest(found) : null;
  }

  async listByFarmId(farmId: string): Promise<Harvest[]> {
    const items = await this.prisma.harvest.findMany({
      where: { farmId },
      include: this.cropsInclude(),
      orderBy: { createdAt: 'asc' }
    });
    return items.map((item) => this.mapHarvest(item));
  }

  async update(id: string, data: UpdateHarvestData): Promise<Harvest> {
    try {
      const updated = await this.prisma.harvest.update({
        where: { id },
        data: {
          label: data.label,
          labelKey: data.labelKey
        },
        include: this.cropsInclude()
      });
      return this.mapHarvest(updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ApplicationError(
          'HARVEST_ALREADY_EXISTS',
          'A harvest with this label already exists for the farm'
        );
      }
      this.rethrowKnown(error);
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        await removeHarvestsWithCropCleanup(tx, [id]);
      });
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  async listCropsByHarvestId(harvestId: string): Promise<Crop[]> {
    const links = await this.prisma.harvestCrop.findMany({
      where: { harvestId },
      include: { crop: true },
      orderBy: { createdAt: 'asc' }
    });
    return links.map((link) => this.mapCrop(link.crop));
  }

  async associateCrop(data: AssociateCropData): Promise<Crop> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const harvest = await tx.harvest.findUnique({
          where: { id: data.harvestId },
          select: { id: true }
        });
        if (!harvest) {
          throw new ApplicationError('RESOURCE_NOT_FOUND', 'Harvest not found');
        }

        const crop = await this.getOrCreateCrop(tx, data);

        try {
          await tx.harvestCrop.create({
            data: {
              harvestId: data.harvestId,
              cropId: crop.id
            }
          });
        } catch (error) {
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
          ) {
            throw new ApplicationError(
              'HARVEST_CROP_ALREADY_EXISTS',
              'This crop is already associated with the harvest'
            );
          }
          throw error;
        }

        return crop;
      });
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  async disassociateCrop(harvestId: string, cropId: string): Promise<void> {
    try {
      await this.prisma.$transaction(async (tx) => {
        const link = await tx.harvestCrop.findUnique({
          where: {
            harvestId_cropId: { harvestId, cropId }
          }
        });
        if (!link) {
          throw new ApplicationError(
            'RESOURCE_NOT_FOUND',
            'Harvest crop association not found'
          );
        }

        await lockCropRowsByIds(tx, [cropId]);
        await tx.harvestCrop.delete({
          where: {
            harvestId_cropId: { harvestId, cropId }
          }
        });
        await deleteOrphanCrops(tx, [cropId]);
      });
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  private async getOrCreateCrop(
    tx: Prisma.TransactionClient,
    data: AssociateCropData
  ): Promise<Crop> {
    try {
      await tx.crop.upsert({
        where: { normalizedName: data.normalizedName },
        create: {
          id: data.cropId,
          name: data.displayName,
          normalizedName: data.normalizedName
        },
        // No-op touch so concurrent upserts have a valid update branch.
        update: {
          normalizedName: data.normalizedName
        }
      });
    } catch (error) {
      // Concurrent creators can still hit P2002 on normalized_name under READ COMMITTED.
      if (
        !(
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        )
      ) {
        throw error;
      }
    }

    let locked = await lockCropRowByNormalizedName(tx, data.normalizedName);
    if (!locked) {
      try {
        await tx.crop.create({
          data: {
            id: data.cropId,
            name: data.displayName,
            normalizedName: data.normalizedName
          }
        });
      } catch (error) {
        if (
          !(
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
          )
        ) {
          throw error;
        }
      }
      locked = await lockCropRowByNormalizedName(tx, data.normalizedName);
    }

    if (!locked) {
      throw new ApplicationError(
        'RESOURCE_CONFLICT',
        'Unable to resolve crop catalog row'
      );
    }

    const crop = await tx.crop.findUniqueOrThrow({ where: { id: locked.id } });
    return this.mapCrop(crop);
  }

  private cropsInclude() {
    return {
      crops: {
        include: { crop: true },
        orderBy: { createdAt: 'asc' as const }
      }
    };
  }

  private mapCrop(record: CropRecord): Crop {
    return {
      id: record.id,
      name: record.name,
      normalizedName: record.normalizedName,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt
    };
  }

  private mapHarvest(record: HarvestWithCrops): Harvest {
    return {
      id: record.id,
      farmId: record.farmId,
      label: record.label,
      labelKey: record.labelKey,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      crops: record.crops.map((link) => this.mapCrop(link.crop))
    };
  }

  private rethrowKnown(error: unknown): never {
    if (error instanceof ApplicationError) {
      throw error;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        const target = error.meta?.target;
        const targets = Array.isArray(target)
          ? target.map(String)
          : typeof target === 'string'
            ? [target]
            : [];

        if (
          targets.some(
            (value) =>
              value.includes('harvest_crops') ||
              value.includes('harvestId') ||
              value.includes('cropId')
          )
        ) {
          throw new ApplicationError(
            'HARVEST_CROP_ALREADY_EXISTS',
            'This crop is already associated with the harvest'
          );
        }

        if (
          targets.some(
            (value) =>
              value.includes('label_key') ||
              value.includes('labelKey') ||
              value.includes('farm_label')
          )
        ) {
          throw new ApplicationError(
            'HARVEST_ALREADY_EXISTS',
            'A harvest with this label already exists for the farm'
          );
        }

        throw new ApplicationError(
          'RESOURCE_CONFLICT',
          'A conflicting harvest resource already exists'
        );
      }

      if (error.code === 'P2025') {
        throw new ApplicationError('RESOURCE_NOT_FOUND', 'Harvest not found');
      }

      if (error.code === 'P2003') {
        throw new ApplicationError(
          'RESOURCE_CONFLICT',
          'Harvest cannot be modified while related records conflict'
        );
      }
    }

    throw error;
  }
}

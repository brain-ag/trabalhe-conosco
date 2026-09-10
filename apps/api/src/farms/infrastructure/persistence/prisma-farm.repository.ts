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
      return this.map(created);
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  async findById(id: string): Promise<Farm | null> {
    const found = await this.prisma.farm.findUnique({ where: { id } });
    return found ? this.map(found) : null;
  }

  async listByProducerId(producerId: string): Promise<Farm[]> {
    const items = await this.prisma.farm.findMany({
      where: { producerId },
      orderBy: { createdAt: 'asc' }
    });
    return items.map((item) => this.map(item));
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
        }
      });
      return this.map(updated);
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

  private map(record: {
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
  }): Farm {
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

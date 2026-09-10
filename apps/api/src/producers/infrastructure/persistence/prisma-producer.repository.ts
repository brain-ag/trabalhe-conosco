import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApplicationError } from '../../../platform/errors/application.error';
import { removeHarvestsWithCropCleanup } from '../../../platform/persistence/crop-cleanup';
import { PrismaService } from '../../../platform/persistence/prisma.service';
import { Producer } from '../../domain/producer';
import {
  CreateProducerData,
  ProducerListQuery,
  ProducerListResult,
  ProducerRepository,
  UpdateProducerData
} from '../../application/producer.repository';

@Injectable()
export class PrismaProducerRepository implements ProducerRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateProducerData): Promise<Producer> {
    try {
      const created = await this.prisma.producer.create({
        data: {
          id: data.id,
          document: data.document,
          name: data.name
        }
      });
      return this.map(created);
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  async findById(id: string): Promise<Producer | null> {
    const found = await this.prisma.producer.findUnique({ where: { id } });
    return found ? this.map(found) : null;
  }

  async list(query: ProducerListQuery): Promise<ProducerListResult> {
    const skip = (query.page - 1) * query.pageSize;
    const [items, totalItems] = await this.prisma.$transaction([
      this.prisma.producer.findMany({
        skip,
        take: query.pageSize,
        orderBy: { createdAt: 'asc' }
      }),
      this.prisma.producer.count()
    ]);

    return {
      items: items.map((item) => this.map(item)),
      totalItems
    };
  }

  async update(id: string, data: UpdateProducerData): Promise<Producer> {
    try {
      const updated = await this.prisma.producer.update({
        where: { id },
        data: {
          ...(data.document !== undefined ? { document: data.document } : {}),
          ...(data.name !== undefined ? { name: data.name } : {})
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
        const farms = await tx.farm.findMany({
          where: { producerId: id },
          select: { id: true }
        });
        const farmIds = farms.map((farm) => farm.id);
        const harvests =
          farmIds.length === 0
            ? []
            : await tx.harvest.findMany({
                where: { farmId: { in: farmIds } },
                select: { id: true }
              });
        await removeHarvestsWithCropCleanup(
          tx,
          harvests.map((harvest) => harvest.id)
        );
        if (farmIds.length > 0) {
          await tx.farm.deleteMany({ where: { id: { in: farmIds } } });
        }
        await tx.producer.delete({ where: { id } });
      });
    } catch (error) {
      this.rethrowKnown(error);
    }
  }

  private map(record: {
    id: string;
    document: string;
    name: string;
    createdAt: Date;
    updatedAt: Date;
  }): Producer {
    return {
      id: record.id,
      document: record.document,
      name: record.name,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt
    };
  }

  private rethrowKnown(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ApplicationError(
        'DOCUMENT_ALREADY_EXISTS',
        'A producer with this document already exists'
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      throw new ApplicationError('RESOURCE_NOT_FOUND', 'Producer not found');
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2003'
    ) {
      throw new ApplicationError(
        'RESOURCE_CONFLICT',
        'Producer cannot be deleted while related records exist'
      );
    }

    throw error;
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ApplicationError } from '../../../platform/errors/application.error';
import { removeHarvestsWithCropCleanup } from '../../../platform/persistence/crop-cleanup';
import { PrismaService } from '../../../platform/persistence/prisma.service';
import { Producer } from '../../domain/producer';
import {
  CreateProducerData,
  ProducerListItem,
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
    const where = this.buildListWhere(query);

    const [records, totalItems] = await this.prisma.$transaction([
      this.prisma.producer.findMany({
        where,
        skip,
        take: query.pageSize,
        orderBy: { createdAt: 'asc' },
        include: {
          farms: {
            orderBy: { name: 'asc' },
            select: {
              name: true,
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
            }
          }
        }
      }),
      this.prisma.producer.count({ where })
    ]);

    return {
      items: records.map((record) => this.mapListItem(record)),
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

  private buildListWhere(query: ProducerListQuery): Prisma.ProducerWhereInput {
    const and: Prisma.ProducerWhereInput[] = [];

    if (query.name !== undefined && query.name.length > 0) {
      and.push({
        name: { contains: query.name, mode: 'insensitive' }
      });
    }

    if (query.document !== undefined && query.document.length > 0) {
      and.push({
        document: { contains: query.document }
      });
    }

    if (query.farm !== undefined && query.farm.length > 0) {
      and.push({
        farms: {
          some: {
            name: { contains: query.farm, mode: 'insensitive' }
          }
        }
      });
    }

    if (query.crop !== undefined && query.crop.length > 0) {
      and.push({
        farms: {
          some: {
            harvests: {
              some: {
                crops: {
                  some: {
                    crop: {
                      name: { contains: query.crop, mode: 'insensitive' }
                    }
                  }
                }
              }
            }
          }
        }
      });
    }

    return and.length > 0 ? { AND: and } : {};
  }

  private mapListItem(record: {
    id: string;
    document: string;
    name: string;
    createdAt: Date;
    updatedAt: Date;
    farms: {
      name: string;
      harvests: {
        crops: { crop: { name: string } }[];
      }[];
    }[];
  }): ProducerListItem {
    const cropNames = new Set<string>();
    for (const farm of record.farms) {
      for (const harvest of farm.harvests) {
        for (const link of harvest.crops) {
          cropNames.add(link.crop.name);
        }
      }
    }

    return {
      ...this.map(record),
      farms: record.farms.map((farm) => farm.name),
      crops: [...cropNames].sort((a, b) => a.localeCompare(b, 'pt-BR'))
    };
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

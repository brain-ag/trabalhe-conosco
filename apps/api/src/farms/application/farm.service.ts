import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ApplicationError } from '../../platform/errors/application.error';
import { Farm, normalizeFarmState, normalizeFarmText } from '../domain/farm';
import { assertValidFarmAreas, FarmAreas } from '../domain/farm-areas';
import { FARM_REPOSITORY, FarmRepository } from './farm.repository';

export interface FarmView {
  id: string;
  producerId: string;
  name: string;
  city: string;
  state: string;
  totalArea: string;
  agriculturalArea: string;
  vegetationArea: string;
  crops: string[];
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class FarmService {
  constructor(
    @Inject(FARM_REPOSITORY)
    private readonly farms: FarmRepository
  ) {}

  async create(
    producerId: string,
    input: {
      name: string;
      city: string;
      state: string;
      totalArea: string;
      agriculturalArea: string;
      vegetationArea: string;
    }
  ): Promise<FarmView> {
    await this.requireProducer(producerId);

    const name = this.requireText(input.name, 'name');
    const city = this.requireText(input.city, 'city');
    const state = this.requireState(input.state);
    const areas = assertValidFarmAreas({
      totalArea: input.totalArea,
      agriculturalArea: input.agriculturalArea,
      vegetationArea: input.vegetationArea
    });

    const created = await this.farms.create({
      id: randomUUID(),
      producerId,
      name,
      city,
      state,
      ...areas
    });

    return this.toView(created);
  }

  async listByProducer(producerId: string): Promise<FarmView[]> {
    await this.requireProducer(producerId);
    const items = await this.farms.listByProducerId(producerId);
    return items.map((item) => this.toView(item));
  }

  async getById(id: string): Promise<FarmView> {
    const farm = await this.requireFarm(id);
    return this.toView(farm);
  }

  async update(
    id: string,
    input: {
      name?: string;
      city?: string;
      state?: string;
      totalArea?: string;
      agriculturalArea?: string;
      vegetationArea?: string;
    }
  ): Promise<FarmView> {
    const current = await this.requireFarm(id);

    if (
      input.name === undefined &&
      input.city === undefined &&
      input.state === undefined &&
      input.totalArea === undefined &&
      input.agriculturalArea === undefined &&
      input.vegetationArea === undefined
    ) {
      throw new ApplicationError(
        'VALIDATION_ERROR',
        'At least one field must be provided',
        {
          fields: [
            {
              field: 'body',
              code: 'EMPTY_UPDATE',
              message: 'Provide at least one farm field'
            }
          ]
        }
      );
    }

    const name =
      input.name !== undefined ? this.requireText(input.name, 'name') : current.name;
    const city =
      input.city !== undefined ? this.requireText(input.city, 'city') : current.city;
    const state =
      input.state !== undefined ? this.requireState(input.state) : current.state;

    const finalAreas: FarmAreas = assertValidFarmAreas({
      totalArea: input.totalArea ?? current.totalArea,
      agriculturalArea: input.agriculturalArea ?? current.agriculturalArea,
      vegetationArea: input.vegetationArea ?? current.vegetationArea
    });

    const updated = await this.farms.update(id, {
      ...(input.name !== undefined ? { name } : {}),
      ...(input.city !== undefined ? { city } : {}),
      ...(input.state !== undefined ? { state } : {}),
      ...(input.totalArea !== undefined ||
      input.agriculturalArea !== undefined ||
      input.vegetationArea !== undefined
        ? finalAreas
        : {})
    });

    return this.toView(updated);
  }

  async delete(id: string): Promise<void> {
    await this.requireFarm(id);
    await this.farms.delete(id);
  }

  private async requireProducer(producerId: string): Promise<void> {
    const exists = await this.farms.producerExists(producerId);
    if (!exists) {
      throw new ApplicationError('RESOURCE_NOT_FOUND', 'Producer not found');
    }
  }

  private async requireFarm(id: string): Promise<Farm> {
    const farm = await this.farms.findById(id);
    if (!farm) {
      throw new ApplicationError('RESOURCE_NOT_FOUND', 'Farm not found');
    }
    return farm;
  }

  private requireText(value: string, field: string): string {
    const normalized = normalizeFarmText(value);
    if (normalized.length === 0) {
      throw new ApplicationError('VALIDATION_ERROR', `${field} must not be blank`, {
        fields: [
          {
            field,
            code: 'NOT_BLANK',
            message: `${field} must not be blank`
          }
        ]
      });
    }
    return normalized;
  }

  private requireState(value: string): string {
    const normalized = normalizeFarmState(value);
    if (normalized.length === 0) {
      throw new ApplicationError('VALIDATION_ERROR', 'state must not be blank', {
        fields: [
          {
            field: 'state',
            code: 'NOT_BLANK',
            message: 'state must not be blank'
          }
        ]
      });
    }
    return normalized;
  }

  private toView(farm: Farm): FarmView {
    return {
      id: farm.id,
      producerId: farm.producerId,
      name: farm.name,
      city: farm.city,
      state: farm.state,
      totalArea: farm.totalArea,
      agriculturalArea: farm.agriculturalArea,
      vegetationArea: farm.vegetationArea,
      crops: farm.crops,
      createdAt: farm.createdAt.toISOString(),
      updatedAt: farm.updatedAt.toISOString()
    };
  }
}

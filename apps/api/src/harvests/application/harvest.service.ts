import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ApplicationError } from '../../platform/errors/application.error';
import { Crop, prepareCropName } from '../domain/crop';
import { Harvest, prepareHarvestLabel } from '../domain/harvest';
import { HARVEST_REPOSITORY, HarvestRepository } from './harvest.repository';

export interface CropView {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface HarvestView {
  id: string;
  farmId: string;
  label: string;
  crops: CropView[];
  createdAt: string;
  updatedAt: string;
}

@Injectable()
export class HarvestService {
  constructor(
    @Inject(HARVEST_REPOSITORY)
    private readonly harvests: HarvestRepository
  ) {}

  async create(farmId: string, input: { label: string }): Promise<HarvestView> {
    await this.requireFarm(farmId);
    const prepared = this.requireLabel(input.label);
    const created = await this.harvests.create({
      id: randomUUID(),
      farmId,
      label: prepared.label,
      labelKey: prepared.labelKey
    });
    return this.toHarvestView(created);
  }

  async listByFarm(farmId: string): Promise<HarvestView[]> {
    await this.requireFarm(farmId);
    const items = await this.harvests.listByFarmId(farmId);
    return items.map((item) => this.toHarvestView(item));
  }

  async getById(id: string): Promise<HarvestView> {
    const harvest = await this.requireHarvest(id);
    return this.toHarvestView(harvest);
  }

  async update(id: string, input: { label: string }): Promise<HarvestView> {
    await this.requireHarvest(id);
    const prepared = this.requireLabel(input.label);
    const updated = await this.harvests.update(id, {
      label: prepared.label,
      labelKey: prepared.labelKey
    });
    return this.toHarvestView(updated);
  }

  async delete(id: string): Promise<void> {
    await this.requireHarvest(id);
    await this.harvests.delete(id);
  }

  async listCrops(harvestId: string): Promise<CropView[]> {
    await this.requireHarvest(harvestId);
    const crops = await this.harvests.listCropsByHarvestId(harvestId);
    return crops.map((crop) => this.toCropView(crop));
  }

  async associateCrop(
    harvestId: string,
    input: { name: string }
  ): Promise<CropView> {
    await this.requireHarvest(harvestId);
    const prepared = this.requireCropName(input.name);
    const crop = await this.harvests.associateCrop({
      harvestId,
      cropId: randomUUID(),
      displayName: prepared.displayName,
      normalizedName: prepared.normalizedName
    });
    return this.toCropView(crop);
  }

  async disassociateCrop(harvestId: string, cropId: string): Promise<void> {
    await this.requireHarvest(harvestId);
    await this.harvests.disassociateCrop(harvestId, cropId);
  }

  private async requireFarm(farmId: string): Promise<void> {
    const exists = await this.harvests.farmExists(farmId);
    if (!exists) {
      throw new ApplicationError('RESOURCE_NOT_FOUND', 'Farm not found');
    }
  }

  private async requireHarvest(id: string): Promise<Harvest> {
    const harvest = await this.harvests.findById(id);
    if (!harvest) {
      throw new ApplicationError('RESOURCE_NOT_FOUND', 'Harvest not found');
    }
    return harvest;
  }

  private requireLabel(label: string): { label: string; labelKey: string } {
    const prepared = prepareHarvestLabel(label);
    if (prepared.label.length === 0) {
      throw new ApplicationError('VALIDATION_ERROR', 'label must not be blank', {
        fields: [
          {
            field: 'label',
            code: 'NOT_BLANK',
            message: 'label must not be blank'
          }
        ]
      });
    }
    return prepared;
  }

  private requireCropName(name: string): {
    displayName: string;
    normalizedName: string;
  } {
    const prepared = prepareCropName(name);
    if (prepared.displayName.length === 0) {
      throw new ApplicationError('VALIDATION_ERROR', 'name must not be blank', {
        fields: [
          {
            field: 'name',
            code: 'NOT_BLANK',
            message: 'name must not be blank'
          }
        ]
      });
    }
    return prepared;
  }

  private toCropView(crop: Crop): CropView {
    return {
      id: crop.id,
      name: crop.name,
      createdAt: crop.createdAt.toISOString(),
      updatedAt: crop.updatedAt.toISOString()
    };
  }

  private toHarvestView(harvest: Harvest): HarvestView {
    return {
      id: harvest.id,
      farmId: harvest.farmId,
      label: harvest.label,
      crops: harvest.crops.map((crop) => this.toCropView(crop)),
      createdAt: harvest.createdAt.toISOString(),
      updatedAt: harvest.updatedAt.toISOString()
    };
  }
}

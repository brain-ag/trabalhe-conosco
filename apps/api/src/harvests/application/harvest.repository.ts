import { Crop } from '../domain/crop';
import { Harvest } from '../domain/harvest';

export interface CreateHarvestData {
  id: string;
  farmId: string;
  label: string;
  labelKey: string;
}

export interface UpdateHarvestData {
  label: string;
  labelKey: string;
}

export interface AssociateCropData {
  harvestId: string;
  cropId: string;
  displayName: string;
  normalizedName: string;
}

export interface HarvestRepository {
  farmExists(farmId: string): Promise<boolean>;
  create(data: CreateHarvestData): Promise<Harvest>;
  findById(id: string): Promise<Harvest | null>;
  listByFarmId(farmId: string): Promise<Harvest[]>;
  update(id: string, data: UpdateHarvestData): Promise<Harvest>;
  delete(id: string): Promise<void>;
  listCropsByHarvestId(harvestId: string): Promise<Crop[]>;
  associateCrop(data: AssociateCropData): Promise<Crop>;
  disassociateCrop(harvestId: string, cropId: string): Promise<void>;
}

export const HARVEST_REPOSITORY = Symbol('HARVEST_REPOSITORY');

import { Farm } from '../domain/farm';
import { FarmAreas } from '../domain/farm-areas';

export interface CreateFarmData extends FarmAreas {
  id: string;
  producerId: string;
  name: string;
  city: string;
  state: string;
}

export interface UpdateFarmData {
  name?: string;
  city?: string;
  state?: string;
  totalArea?: string;
  agriculturalArea?: string;
  vegetationArea?: string;
}

export interface FarmRepository {
  create(data: CreateFarmData): Promise<Farm>;
  findById(id: string): Promise<Farm | null>;
  listByProducerId(producerId: string): Promise<Farm[]>;
  update(id: string, data: UpdateFarmData): Promise<Farm>;
  /** Deletes farm and harvest/crop descendants transactionally (no DB cascades). */
  delete(id: string): Promise<void>;
  producerExists(producerId: string): Promise<boolean>;
}

export const FARM_REPOSITORY = Symbol('FARM_REPOSITORY');

import { Producer } from '../domain/producer';

export interface CreateProducerData {
  id: string;
  document: string;
  name: string;
}

export interface UpdateProducerData {
  document?: string;
  name?: string;
}

export interface ProducerListQuery {
  page: number;
  pageSize: number;
  name?: string;
  document?: string;
  farm?: string;
  crop?: string;
}

export interface ProducerListItem extends Producer {
  farms: string[];
  crops: string[];
}

export interface ProducerListResult {
  items: ProducerListItem[];
  totalItems: number;
}

export interface ProducerRepository {
  create(data: CreateProducerData): Promise<Producer>;
  findById(id: string): Promise<Producer | null>;
  list(query: ProducerListQuery): Promise<ProducerListResult>;
  update(id: string, data: UpdateProducerData): Promise<Producer>;
  /** Deletes producer and farm/harvest/crop descendants transactionally (no DB cascades). */
  delete(id: string): Promise<void>;
}

export const PRODUCER_REPOSITORY = Symbol('PRODUCER_REPOSITORY');

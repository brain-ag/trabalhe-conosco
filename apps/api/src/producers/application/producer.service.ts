import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ApplicationError } from '../../platform/errors/application.error';
import { normalizeProducerName, Producer } from '../domain/producer';
import { deriveDocumentType, parseRuralDocument } from '../domain/rural-document';
import {
  PRODUCER_REPOSITORY,
  ProducerListQuery,
  ProducerListResult,
  ProducerRepository
} from './producer.repository';

export interface ProducerView {
  id: string;
  documentType: 'CPF' | 'CNPJ';
  document: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProducerListItemView extends ProducerView {
  farms: string[];
  crops: string[];
}

export interface PaginatedProducerView {
  items: ProducerListItemView[];
  meta: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

@Injectable()
export class ProducerService {
  constructor(
    @Inject(PRODUCER_REPOSITORY)
    private readonly producers: ProducerRepository
  ) {}

  async create(input: { document: string; name: string }): Promise<ProducerView> {
    const document = parseRuralDocument(input.document);
    const name = this.requireName(input.name);
    const created = await this.producers.create({
      id: randomUUID(),
      document: document.digits,
      name
    });
    return this.toView(created);
  }

  async list(query: ProducerListQuery): Promise<PaginatedProducerView> {
    const page = query.page;
    const pageSize = query.pageSize;
    const result: ProducerListResult = await this.producers.list({
      page,
      pageSize,
      name: query.name,
      document: query.document,
      farm: query.farm,
      crop: query.crop
    });
    const totalPages =
      result.totalItems === 0 ? 0 : Math.ceil(result.totalItems / pageSize);

    return {
      items: result.items.map((item) => ({
        ...this.toView(item),
        farms: item.farms,
        crops: item.crops
      })),
      meta: {
        page,
        pageSize,
        totalItems: result.totalItems,
        totalPages
      }
    };
  }

  async getById(id: string): Promise<ProducerView> {
    const producer = await this.requireProducer(id);
    return this.toView(producer);
  }

  async update(
    id: string,
    input: { document?: string; name?: string }
  ): Promise<ProducerView> {
    await this.requireProducer(id);

    if (input.document === undefined && input.name === undefined) {
      throw new ApplicationError(
        'VALIDATION_ERROR',
        'At least one field must be provided',
        {
          fields: [
            {
              field: 'body',
              code: 'EMPTY_UPDATE',
              message: 'Provide document and/or name'
            }
          ]
        }
      );
    }

    const data: { document?: string; name?: string } = {};
    if (input.document !== undefined) {
      data.document = parseRuralDocument(input.document).digits;
    }
    if (input.name !== undefined) {
      data.name = this.requireName(input.name);
    }

    const updated = await this.producers.update(id, data);
    return this.toView(updated);
  }

  async delete(id: string): Promise<void> {
    await this.requireProducer(id);
    await this.producers.delete(id);
  }

  private async requireProducer(id: string): Promise<Producer> {
    const producer = await this.producers.findById(id);
    if (!producer) {
      throw new ApplicationError('RESOURCE_NOT_FOUND', 'Producer not found');
    }
    return producer;
  }

  private requireName(name: string): string {
    const normalized = normalizeProducerName(name);
    if (normalized.length === 0) {
      throw new ApplicationError('VALIDATION_ERROR', 'Name must not be blank', {
        fields: [
          {
            field: 'name',
            code: 'NOT_BLANK',
            message: 'Name must not be blank'
          }
        ]
      });
    }
    return normalized;
  }

  private toView(producer: Producer): ProducerView {
    return {
      id: producer.id,
      documentType: deriveDocumentType(producer.document),
      document: producer.document,
      name: producer.name,
      createdAt: producer.createdAt.toISOString(),
      updatedAt: producer.updatedAt.toISOString()
    };
  }
}

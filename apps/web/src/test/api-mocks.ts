import type {
  CropResponse,
  FarmResponse,
  HarvestResponse,
  ProducerResponse
} from '../services/types';

export function buildProducer(
  overrides: Partial<ProducerResponse> & {
    farms?: string[];
    crops?: string[];
  } = {}
): ProducerResponse & { farms: string[]; crops: string[] } {
  const { farms, crops, ...producerOverrides } = overrides;
  return {
    id: '11111111-1111-4111-8111-111111111111',
    documentType: 'CPF',
    document: '39053344705',
    name: 'Maria Souza',
    createdAt: '2026-09-10T12:00:00.000Z',
    updatedAt: '2026-09-10T12:00:00.000Z',
    ...producerOverrides,
    farms: farms ?? [],
    crops: crops ?? []
  };
}

export function buildFarm(overrides: Partial<FarmResponse> = {}): FarmResponse {
  return {
    id: '22222222-2222-4222-8222-222222222222',
    producerId: '11111111-1111-4111-8111-111111111111',
    name: 'Fazenda Boa Vista',
    city: 'Ribeirão Preto',
    state: 'SP',
    totalArea: '100.50',
    agriculturalArea: '60.25',
    vegetationArea: '40.25',
    crops: [],
    createdAt: '2026-09-10T12:00:00.000Z',
    updatedAt: '2026-09-10T12:00:00.000Z',
    ...overrides
  };
}

export function buildCrop(overrides: Partial<CropResponse> = {}): CropResponse {
  return {
    id: '44444444-4444-4444-8444-444444444444',
    name: 'Soja',
    createdAt: '2026-09-10T12:00:00.000Z',
    updatedAt: '2026-09-10T12:00:00.000Z',
    ...overrides
  };
}

export function buildHarvest(
  overrides: Partial<HarvestResponse> = {}
): HarvestResponse {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    farmId: '22222222-2222-4222-8222-222222222222',
    label: 'Safra 2021',
    crops: [],
    createdAt: '2026-09-10T12:00:00.000Z',
    updatedAt: '2026-09-10T12:00:00.000Z',
    ...overrides
  };
}

export function jsonResponse(body: unknown, status = 200): Promise<Response> {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' }
    })
  );
}

export function emptyResponse(status: number): Promise<Response> {
  return Promise.resolve(new Response(null, { status }));
}

export function apiErrorResponse(
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>
): Promise<Response> {
  return jsonResponse(
    {
      error: {
        code,
        message,
        details,
        timestamp: '2026-09-10T12:00:00.000Z',
        requestId: 'req-test-001'
      }
    },
    status
  );
}

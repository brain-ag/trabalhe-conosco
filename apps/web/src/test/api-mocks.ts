import type { ProducerResponse } from '../services/types';

export function buildProducer(
  overrides: Partial<ProducerResponse> = {}
): ProducerResponse {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    documentType: 'CPF',
    document: '39053344705',
    name: 'Maria Souza',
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

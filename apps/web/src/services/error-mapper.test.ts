import {
  mapProducerApiError,
  mapFarmApiError,
  DOCUMENT_ALREADY_EXISTS_MESSAGE,
  AREA_ALLOCATION_API_MESSAGE
} from './error-mapper';

describe('mapProducerApiError', () => {
  it('maps DOCUMENT_ALREADY_EXISTS to a specific document conflict message', () => {
    const mapped = mapProducerApiError({
      status: 409,
      data: {
        error: {
          code: 'DOCUMENT_ALREADY_EXISTS',
          message: 'Document already exists',
          timestamp: '2026-09-10T12:00:00.000Z',
          requestId: 'req-1'
        }
      }
    });

    expect(mapped.code).toBe('DOCUMENT_ALREADY_EXISTS');
    expect(mapped.message).toBe(DOCUMENT_ALREADY_EXISTS_MESSAGE);
    expect(mapped.fieldErrors.document).toBe(DOCUMENT_ALREADY_EXISTS_MESSAGE);
  });

  it('maps INVALID_DOCUMENT to the document field', () => {
    const mapped = mapProducerApiError({
      status: 400,
      data: {
        error: {
          code: 'INVALID_DOCUMENT',
          message: 'Invalid CPF document',
          timestamp: '2026-09-10T12:00:00.000Z',
          requestId: 'req-2'
        }
      }
    });

    expect(mapped.fieldErrors.document).toBe('Invalid CPF document');
  });

  it('maps details.fields onto form fields', () => {
    const mapped = mapProducerApiError({
      status: 400,
      data: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Name must not be blank',
          details: {
            fields: [
              {
                field: 'name',
                code: 'NOT_BLANK',
                message: 'Name must not be blank'
              }
            ]
          },
          timestamp: '2026-09-10T12:00:00.000Z',
          requestId: 'req-3'
        }
      }
    });

    expect(mapped.fieldErrors.name).toBe('Name must not be blank');
  });
});

describe('mapFarmApiError', () => {
  it('maps AREA_ALLOCATION details onto areas', () => {
    const mapped = mapFarmApiError({
      status: 400,
      data: {
        error: {
          code: 'INVALID_FARM_AREAS',
          message: 'Agricultural area plus vegetation area must not exceed total area',
          details: {
            fields: [
              {
                field: 'areas',
                code: 'AREA_ALLOCATION',
                message: 'agriculturalArea + vegetationArea must be less than or equal to totalArea'
              }
            ]
          },
          timestamp: '2026-09-10T12:00:00.000Z',
          requestId: 'req-farm-1'
        }
      }
    });

    expect(mapped.fieldErrors.areas).toBe(AREA_ALLOCATION_API_MESSAGE);
    expect(mapped.message).toBe(AREA_ALLOCATION_API_MESSAGE);
  });
});

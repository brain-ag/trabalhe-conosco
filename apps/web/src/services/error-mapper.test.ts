import {
  mapProducerApiError,
  mapFarmApiError,
  mapHarvestApiError,
  DOCUMENT_ALREADY_EXISTS_MESSAGE,
  INVALID_CPF_DOCUMENT_MESSAGE,
  INVALID_CNPJ_DOCUMENT_MESSAGE,
  PRODUCER_NAME_BLANK_MESSAGE,
  AREA_ALLOCATION_API_MESSAGE,
  HARVEST_ALREADY_EXISTS_MESSAGE,
  HARVEST_CROP_ALREADY_EXISTS_MESSAGE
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

  it('maps INVALID_DOCUMENT CPF to a Portuguese document field message', () => {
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

    expect(mapped.fieldErrors.document).toBe(INVALID_CPF_DOCUMENT_MESSAGE);
    expect(mapped.message).toBe(INVALID_CPF_DOCUMENT_MESSAGE);
  });

  it('maps INVALID_DOCUMENT CNPJ to a Portuguese document field message', () => {
    const mapped = mapProducerApiError({
      status: 400,
      data: {
        error: {
          code: 'INVALID_DOCUMENT',
          message: 'Invalid CNPJ document',
          timestamp: '2026-09-10T12:00:00.000Z',
          requestId: 'req-2b'
        }
      }
    });

    expect(mapped.fieldErrors.document).toBe(INVALID_CNPJ_DOCUMENT_MESSAGE);
    expect(mapped.message).toBe(INVALID_CNPJ_DOCUMENT_MESSAGE);
  });

  it('maps details.fields onto form fields in Portuguese', () => {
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

    expect(mapped.fieldErrors.name).toBe(PRODUCER_NAME_BLANK_MESSAGE);
    expect(mapped.message).toBe(PRODUCER_NAME_BLANK_MESSAGE);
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

describe('mapHarvestApiError', () => {
  it('maps HARVEST_ALREADY_EXISTS to the label field', () => {
    const mapped = mapHarvestApiError({
      status: 409,
      data: {
        error: {
          code: 'HARVEST_ALREADY_EXISTS',
          message: 'Harvest already exists',
          timestamp: '2026-09-10T12:00:00.000Z',
          requestId: 'req-h-1'
        }
      }
    });

    expect(mapped.code).toBe('HARVEST_ALREADY_EXISTS');
    expect(mapped.message).toBe(HARVEST_ALREADY_EXISTS_MESSAGE);
    expect(mapped.fieldErrors.label).toBe(HARVEST_ALREADY_EXISTS_MESSAGE);
  });

  it('maps HARVEST_CROP_ALREADY_EXISTS to the name field', () => {
    const mapped = mapHarvestApiError({
      status: 409,
      data: {
        error: {
          code: 'HARVEST_CROP_ALREADY_EXISTS',
          message: 'Crop already associated',
          timestamp: '2026-09-10T12:00:00.000Z',
          requestId: 'req-h-2'
        }
      }
    });

    expect(mapped.code).toBe('HARVEST_CROP_ALREADY_EXISTS');
    expect(mapped.message).toBe(HARVEST_CROP_ALREADY_EXISTS_MESSAGE);
    expect(mapped.fieldErrors.name).toBe(HARVEST_CROP_ALREADY_EXISTS_MESSAGE);
  });

  it('maps VALIDATION_ERROR field details', () => {
    const mapped = mapHarvestApiError({
      status: 400,
      data: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'label must not be blank',
          details: {
            fields: [
              {
                field: 'label',
                code: 'NOT_BLANK',
                message: 'label must not be blank'
              }
            ]
          },
          timestamp: '2026-09-10T12:00:00.000Z',
          requestId: 'req-h-3'
        }
      }
    });

    expect(mapped.fieldErrors.label).toBe('label must not be blank');
  });
});

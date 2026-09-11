import { mapProducerApiError, DOCUMENT_ALREADY_EXISTS_MESSAGE } from './error-mapper';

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

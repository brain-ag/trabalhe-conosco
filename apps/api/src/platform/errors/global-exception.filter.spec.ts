import {
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger
} from '@nestjs/common';
import { ApplicationError } from './application.error';
import { GlobalExceptionFilter } from './global-exception.filter';

interface SentErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    timestamp: string;
    requestId: string;
  };
}

describe('GlobalExceptionFilter', () => {
  const loggerError = jest.spyOn(Logger.prototype, 'error').mockImplementation();

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    loggerError.mockRestore();
  });

  function createHost(requestId = 'req-filter-001'): {
    host: ArgumentsHost;
    getBody: () => SentErrorBody | undefined;
    statusCodes: number[];
  } {
    let body: SentErrorBody | undefined;
    const statusCodes: number[] = [];

    const host = {
      switchToHttp: () => ({
        getResponse: () => ({
          status: (code: number) => {
            statusCodes.push(code);
            return {
              send: (value: SentErrorBody) => {
                body = value;
              }
            };
          }
        }),
        getRequest: () => ({ requestId })
      })
    } as unknown as ArgumentsHost;

    return {
      host,
      getBody: () => body,
      statusCodes
    };
  }

  it('maps ApplicationError codes to ApiErrorResponse with requestId', () => {
    const filter = new GlobalExceptionFilter();
    const { host, getBody, statusCodes } = createHost();

    filter.catch(
      new ApplicationError('RESOURCE_NOT_FOUND', 'Producer not found'),
      host
    );

    expect(statusCodes).toEqual([HttpStatus.NOT_FOUND]);
    expect(getBody()?.error).toMatchObject({
      code: 'RESOURCE_NOT_FOUND',
      message: 'Producer not found',
      requestId: 'req-filter-001'
    });
    expect(typeof getBody()?.error.timestamp).toBe('string');
  });

  it('maps HttpException 409 to RESOURCE_CONFLICT', () => {
    const filter = new GlobalExceptionFilter();
    const { host, getBody, statusCodes } = createHost();

    filter.catch(new HttpException('Conflict', HttpStatus.CONFLICT), host);

    expect(statusCodes).toEqual([HttpStatus.CONFLICT]);
    expect(getBody()?.error).toMatchObject({
      code: 'RESOURCE_CONFLICT',
      message: 'Conflict',
      requestId: 'req-filter-001'
    });
  });

  it('maps HttpException 503 to SERVICE_NOT_READY', () => {
    const filter = new GlobalExceptionFilter();
    const { host, getBody, statusCodes } = createHost();

    filter.catch(
      new HttpException('Unavailable', HttpStatus.SERVICE_UNAVAILABLE),
      host
    );

    expect(statusCodes).toEqual([HttpStatus.SERVICE_UNAVAILABLE]);
    expect(getBody()?.error).toMatchObject({
      code: 'SERVICE_NOT_READY',
      message: 'Unavailable',
      requestId: 'req-filter-001'
    });
  });

  it('maps unexpected errors to INTERNAL_ERROR without leaking stack in body', () => {
    const filter = new GlobalExceptionFilter();
    const { host, getBody, statusCodes } = createHost();

    filter.catch(new Error('boom with secret'), host);

    expect(statusCodes).toEqual([HttpStatus.INTERNAL_SERVER_ERROR]);
    expect(getBody()?.error).toMatchObject({
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
      requestId: 'req-filter-001'
    });
    expect(JSON.stringify(getBody())).not.toContain('boom');
  });

  it('redacts sensitive keys from ApplicationError details in the response', () => {
    const filter = new GlobalExceptionFilter();
    const { host, getBody } = createHost();

    filter.catch(
      new ApplicationError('VALIDATION_ERROR', 'Request validation failed', {
        document: '39053344705',
        fields: [{ field: 'name', code: 'isString', message: 'must be a string' }]
      }),
      host
    );

    expect(getBody()?.error).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: {
        document: '[REDACTED]',
        fields: [
          { field: 'name', code: 'isString', message: 'must be a string' }
        ]
      },
      requestId: 'req-filter-001'
    });
  });
});

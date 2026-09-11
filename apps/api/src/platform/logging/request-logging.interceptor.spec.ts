import { CallHandler, ExecutionContext, Logger } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { ApplicationError } from '../errors/application.error';
import { RequestLoggingInterceptor } from './request-logging.interceptor';
import { RequestWithId } from './request-context';

describe('RequestLoggingInterceptor', () => {
  const loggerDebug = jest.spyOn(Logger.prototype, 'debug').mockImplementation();
  const loggerLog = jest.spyOn(Logger.prototype, 'log').mockImplementation();

  afterEach(() => {
    jest.clearAllMocks();
  });

  afterAll(() => {
    loggerDebug.mockRestore();
    loggerLog.mockRestore();
  });

  function createContext(route = '/api/v1/health'): ExecutionContext {
    const request = {
      requestId: 'req-log-0001',
      startTimeMs: Date.now() - 12,
      method: 'GET',
      url: route,
      routeOptions: { url: route }
    } as RequestWithId;

    return {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({ statusCode: 200 })
      })
    } as unknown as ExecutionContext;
  }

  it('logs successful health probes at debug with final status', (done) => {
    const interceptor = new RequestLoggingInterceptor();
    const next: CallHandler = { handle: () => of({ status: 'ok' }) };

    interceptor.intercept(createContext('/api/v1/health'), next).subscribe({
      next: () => {
        expect(loggerDebug).toHaveBeenCalledTimes(1);
        expect(loggerLog).not.toHaveBeenCalled();
        const payload = JSON.parse(
          loggerDebug.mock.calls[0]?.[0] as string
        ) as Record<string, unknown>;
        expect(payload).toMatchObject({
          message: 'request.completed',
          requestId: 'req-log-0001',
          route: '/api/v1/health',
          statusCode: 200,
          level: 'debug'
        });
        expect(typeof payload.durationMs).toBe('number');
        done();
      },
      error: done
    });
  });

  it('logs failed health readiness with 503 and never uses debug success', (done) => {
    const interceptor = new RequestLoggingInterceptor();
    const next: CallHandler = {
      handle: () =>
        throwError(
          () =>
            new ApplicationError('SERVICE_NOT_READY', 'Application is not ready')
        )
    };

    interceptor.intercept(createContext('/api/v1/health'), next).subscribe({
      next: () => {
        done(new Error('expected error path'));
      },
      error: () => {
        try {
          expect(loggerDebug).not.toHaveBeenCalled();
          expect(loggerLog).toHaveBeenCalledTimes(1);
          const payload = JSON.parse(
            loggerLog.mock.calls[0]?.[0] as string
          ) as Record<string, unknown>;
          expect(payload).toMatchObject({
            message: 'request.completed',
            requestId: 'req-log-0001',
            route: '/api/v1/health',
            statusCode: 503,
            errorCode: 'SERVICE_NOT_READY',
            level: 'log'
          });
          done();
        } catch (assertionError) {
          done(assertionError);
        }
      }
    });
  });
});

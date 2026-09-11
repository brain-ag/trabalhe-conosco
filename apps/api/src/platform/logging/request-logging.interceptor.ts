import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { FastifyReply } from 'fastify';
import {
  resolveErrorCode,
  resolveErrorHttpStatus
} from '../errors/error-http-status';
import { RequestWithId } from './request-context';
import { redactSensitive } from './redact';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<RequestWithId>();
    const response = http.getResponse<FastifyReply>();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logCompleted(request, response.statusCode);
        },
        error: (exception: unknown) => {
          // Derive the final HTTP status before the exception filter sends the body,
          // so failed requests never emit a success/debug completion log.
          const statusCode = resolveErrorHttpStatus(exception);
          this.logCompleted(request, statusCode, resolveErrorCode(exception));
        }
      })
    );
  }

  private logCompleted(
    request: RequestWithId,
    statusCode: number,
    errorCode?: string
  ): void {
    const durationMs = Date.now() - request.startTimeMs;
    const route = request.routeOptions.url ?? request.url.split('?')[0] ?? 'unknown';
    const isSuccessfulHealth = route.includes('/health') && statusCode < 400;
    const payload = redactSensitive({
      timestamp: new Date().toISOString(),
      level: isSuccessfulHealth ? 'debug' : 'log',
      message: 'request.completed',
      service: 'agro-brain-api',
      environment: process.env.NODE_ENV ?? 'development',
      requestId: request.requestId,
      method: request.method,
      route,
      statusCode,
      durationMs,
      ...(errorCode ? { errorCode } : {})
    });

    const serialized = JSON.stringify(payload);

    if (isSuccessfulHealth) {
      this.logger.debug(serialized);
      return;
    }

    this.logger.log(serialized);
  }
}

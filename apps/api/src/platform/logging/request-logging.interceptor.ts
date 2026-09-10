import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { FastifyReply } from 'fastify';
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
          this.log(request, response.statusCode);
        },
        error: () => {
          this.log(request, response.statusCode || 500);
        }
      })
    );
  }

  private log(request: RequestWithId, statusCode: number): void {
    const durationMs = Date.now() - request.startTimeMs;
    const route = request.routeOptions.url ?? request.url.split('?')[0] ?? 'unknown';

    this.logger.log(
      JSON.stringify(
        redactSensitive({
          timestamp: new Date().toISOString(),
          level: 'log',
          message: 'request.completed',
          service: 'agro-brain-api',
          environment: process.env.NODE_ENV ?? 'development',
          requestId: request.requestId,
          method: request.method,
          route,
          statusCode,
          durationMs
        })
      )
    );
  }
}

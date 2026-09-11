import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger
} from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { ApplicationError } from './application.error';
import {
  STATUS_BY_CODE,
  codeFromHttpStatus
} from './error-http-status';
import { redactSensitive } from '../logging/redact';

interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    timestamp: string;
    requestId: string;
  };
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest & { requestId?: string }>();
    const requestId = request.requestId ?? 'unknown';
    const timestamp = new Date().toISOString();

    if (exception instanceof ApplicationError) {
      const status = STATUS_BY_CODE[exception.code];
      const body: ApiErrorBody = {
        error: {
          code: exception.code,
          message: exception.message,
          ...(exception.details
            ? { details: redactSensitive(exception.details) as Record<string, unknown> }
            : {}),
          timestamp,
          requestId
        }
      };

      // Known errors are recorded once via request.completed in the interceptor.
      void response.status(status).send(body);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      let message = exception.message;

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        'message' in exceptionResponse
      ) {
        const rawMessage = (exceptionResponse as { message: string | string[] })
          .message;
        message = Array.isArray(rawMessage)
          ? (rawMessage[0] ?? message)
          : rawMessage;
      }

      const code = codeFromHttpStatus(status);
      const body: ApiErrorBody = {
        error: {
          code,
          message,
          timestamp,
          requestId
        }
      };

      void response.status(status).send(body);
      return;
    }

    // Unexpected errors keep stack only in this filter log (not in the HTTP body).
    this.logger.error(
      JSON.stringify(
        redactSensitive({
          requestId,
          message: 'Unhandled exception',
          errorCode: 'INTERNAL_ERROR',
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR
        })
      ),
      exception instanceof Error ? exception.stack : undefined
    );

    const body: ApiErrorBody = {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
        timestamp,
        requestId
      }
    };
    void response.status(HttpStatus.INTERNAL_SERVER_ERROR).send(body);
  }
}

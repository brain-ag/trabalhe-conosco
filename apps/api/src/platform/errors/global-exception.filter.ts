import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger
} from '@nestjs/common';
import { FastifyReply, FastifyRequest } from 'fastify';
import { ApplicationError, ErrorCode } from './application.error';

interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    timestamp: string;
    requestId: string;
  };
}

const STATUS_BY_CODE: Record<ErrorCode, HttpStatus> = {
  VALIDATION_ERROR: HttpStatus.BAD_REQUEST,
  INVALID_DOCUMENT: HttpStatus.BAD_REQUEST,
  INVALID_FARM_AREAS: HttpStatus.BAD_REQUEST,
  DOCUMENT_ALREADY_EXISTS: HttpStatus.CONFLICT,
  HARVEST_ALREADY_EXISTS: HttpStatus.CONFLICT,
  HARVEST_CROP_ALREADY_EXISTS: HttpStatus.CONFLICT,
  RESOURCE_NOT_FOUND: HttpStatus.NOT_FOUND,
  RESOURCE_CONFLICT: HttpStatus.CONFLICT,
  INTERNAL_ERROR: HttpStatus.INTERNAL_SERVER_ERROR,
  SERVICE_NOT_READY: HttpStatus.SERVICE_UNAVAILABLE
};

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
          ...(exception.details ? { details: exception.details } : {}),
          timestamp,
          requestId
        }
      };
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

      const code =
        status === 400
          ? 'VALIDATION_ERROR'
          : status === 404
            ? 'RESOURCE_NOT_FOUND'
            : 'INTERNAL_ERROR';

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

    this.logger.error(
      {
        requestId,
        message: 'Unhandled exception',
        errorCode: 'INTERNAL_ERROR'
      },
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

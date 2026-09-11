import { HttpException, HttpStatus } from '@nestjs/common';
import { ApplicationError, ErrorCode } from './application.error';

export const STATUS_BY_CODE: Record<ErrorCode, HttpStatus> = {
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

export function codeFromHttpStatus(status: number): ErrorCode {
  switch (status) {
    case 400:
      return 'VALIDATION_ERROR';
    case 404:
      return 'RESOURCE_NOT_FOUND';
    case 409:
      return 'RESOURCE_CONFLICT';
    case 503:
      return 'SERVICE_NOT_READY';
    default:
      return 'INTERNAL_ERROR';
  }
}

export function resolveErrorHttpStatus(exception: unknown): number {
  if (exception instanceof ApplicationError) {
    return STATUS_BY_CODE[exception.code];
  }

  if (exception instanceof HttpException) {
    return exception.getStatus();
  }

  return HttpStatus.INTERNAL_SERVER_ERROR;
}

export function resolveErrorCode(exception: unknown): ErrorCode {
  if (exception instanceof ApplicationError) {
    return exception.code;
  }

  if (exception instanceof HttpException) {
    return codeFromHttpStatus(exception.getStatus());
  }

  return 'INTERNAL_ERROR';
}

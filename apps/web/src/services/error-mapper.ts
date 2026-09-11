import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { ApiErrorBody, ApiErrorResponse, ApiFieldErrorDetail } from './types';

export interface MappedApiError {
  code: string;
  message: string;
  fieldErrors: Partial<Record<string, string>>;
  requestId?: string;
}

const DOCUMENT_ALREADY_EXISTS_MESSAGE =
  'Este documento já está cadastrado.';

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (value === null || typeof value !== 'object') {
    return false;
  }

  if (!('error' in value)) {
    return false;
  }

  const error = value.error;
  if (error === null || typeof error !== 'object') {
    return false;
  }

  const body = error as Partial<ApiErrorBody>;
  return typeof body.code === 'string' && typeof body.message === 'string';
}

export function extractApiErrorBody(error: unknown): ApiErrorBody | null {
  if (error === null || typeof error !== 'object') {
    return null;
  }

  if ('data' in error && isApiErrorResponse(error.data)) {
    return error.data.error;
  }

  if (isApiErrorResponse(error)) {
    return error.error;
  }

  return null;
}

function readFieldDetails(
  details: Record<string, unknown> | undefined
): ApiFieldErrorDetail[] {
  if (details === undefined) {
    return [];
  }

  const fields = details.fields;
  if (!Array.isArray(fields)) {
    return [];
  }

  return fields.filter((item): item is ApiFieldErrorDetail => {
    if (item === null || typeof item !== 'object') {
      return false;
    }

    const candidate = item as Partial<ApiFieldErrorDetail>;
    return (
      typeof candidate.field === 'string' &&
      typeof candidate.code === 'string' &&
      typeof candidate.message === 'string'
    );
  });
}

export function mapProducerApiError(error: unknown): MappedApiError {
  const body = extractApiErrorBody(error);

  if (body === null) {
    return {
      code: 'UNKNOWN_ERROR',
      message: 'Não foi possível concluir a operação. Tente novamente.',
      fieldErrors: {}
    };
  }

  const fieldErrors: Partial<Record<string, string>> = {};

  if (body.code === 'DOCUMENT_ALREADY_EXISTS') {
    fieldErrors.document = DOCUMENT_ALREADY_EXISTS_MESSAGE;
    return {
      code: body.code,
      message: DOCUMENT_ALREADY_EXISTS_MESSAGE,
      fieldErrors,
      requestId: body.requestId
    };
  }

  if (body.code === 'INVALID_DOCUMENT') {
    fieldErrors.document = body.message;
  }

  for (const detail of readFieldDetails(body.details)) {
    if (detail.field === 'body') {
      continue;
    }

    fieldErrors[detail.field] = detail.message;
  }

  return {
    code: body.code,
    message: body.message,
    fieldErrors,
    requestId: body.requestId
  };
}

export function isNotFoundQueryError(error: unknown): boolean {
  if (error === null || typeof error !== 'object') {
    return false;
  }

  const candidate = error as Partial<FetchBaseQueryError>;
  return candidate.status === 404;
}

export { DOCUMENT_ALREADY_EXISTS_MESSAGE };

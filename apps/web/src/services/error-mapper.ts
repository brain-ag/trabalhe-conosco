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

const INVALID_CPF_DOCUMENT_MESSAGE = 'CPF inválido.';

const INVALID_CNPJ_DOCUMENT_MESSAGE = 'CNPJ inválido.';

const INVALID_DOCUMENT_FORMAT_MESSAGE =
  'Informe apenas dígitos ou a máscara padrão de CPF/CNPJ.';

const INVALID_DOCUMENT_LENGTH_MESSAGE =
  'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).';

const INVALID_DOCUMENT_FALLBACK_MESSAGE = 'Documento inválido.';

const PRODUCER_NAME_BLANK_MESSAGE = 'Informe o nome do produtor.';

const PRODUCER_NOT_FOUND_MESSAGE =
  'O produtor solicitado não existe ou foi removido.';

const AREA_ALLOCATION_API_MESSAGE =
  'A soma de área agricultável e vegetação não pode ultrapassar a área total.';

function translateInvalidDocumentMessage(message: string): string {
  if (/Invalid CNPJ/i.test(message)) {
    return INVALID_CNPJ_DOCUMENT_MESSAGE;
  }
  if (/Invalid CPF/i.test(message)) {
    return INVALID_CPF_DOCUMENT_MESSAGE;
  }
  if (/11 digits|14 digits/i.test(message)) {
    return INVALID_DOCUMENT_LENGTH_MESSAGE;
  }
  if (/digits or a known/i.test(message) || /CPF\/CNPJ mask/i.test(message)) {
    return INVALID_DOCUMENT_FORMAT_MESSAGE;
  }
  return INVALID_DOCUMENT_FALLBACK_MESSAGE;
}

function translateProducerFieldMessage(field: string, message: string): string {
  if (field === 'name' && /must not be blank/i.test(message)) {
    return PRODUCER_NAME_BLANK_MESSAGE;
  }
  if (field === 'document') {
    return translateInvalidDocumentMessage(message);
  }
  return message;
}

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
    const translated = translateInvalidDocumentMessage(body.message);
    fieldErrors.document = translated;
    return {
      code: body.code,
      message: translated,
      fieldErrors,
      requestId: body.requestId
    };
  }

  if (body.code === 'RESOURCE_NOT_FOUND') {
    return {
      code: body.code,
      message: PRODUCER_NOT_FOUND_MESSAGE,
      fieldErrors,
      requestId: body.requestId
    };
  }

  for (const detail of readFieldDetails(body.details)) {
    if (detail.field === 'body') {
      continue;
    }

    fieldErrors[detail.field] = translateProducerFieldMessage(
      detail.field,
      detail.message
    );
  }

  const message =
    body.code === 'VALIDATION_ERROR' && fieldErrors.name !== undefined
      ? fieldErrors.name
      : body.message === 'Name must not be blank'
        ? PRODUCER_NAME_BLANK_MESSAGE
        : body.message;

  return {
    code: body.code,
    message,
    fieldErrors,
    requestId: body.requestId
  };
}

export function mapFarmApiError(error: unknown): MappedApiError {
  const body = extractApiErrorBody(error);

  if (body === null) {
    return {
      code: 'UNKNOWN_ERROR',
      message: 'Não foi possível concluir a operação. Tente novamente.',
      fieldErrors: {}
    };
  }

  const fieldErrors: Partial<Record<string, string>> = {};

  for (const detail of readFieldDetails(body.details)) {
    if (detail.field === 'body') {
      continue;
    }

    if (detail.field === 'areas' || detail.code === 'AREA_ALLOCATION') {
      fieldErrors.areas = AREA_ALLOCATION_API_MESSAGE;
      continue;
    }

    fieldErrors[detail.field] = detail.message;
  }

  if (
    body.code === 'INVALID_FARM_AREAS' &&
    fieldErrors.areas === undefined &&
    Object.keys(fieldErrors).length === 0
  ) {
    fieldErrors.areas = body.message;
  }

  return {
    code: body.code,
    message: fieldErrors.areas ?? body.message,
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

const HARVEST_ALREADY_EXISTS_MESSAGE =
  'Já existe uma safra com este rótulo nesta fazenda.';

const HARVEST_CROP_ALREADY_EXISTS_MESSAGE =
  'Esta cultura já está associada a esta safra.';

const HARVEST_NOT_FOUND_MESSAGE =
  'A safra solicitada não existe ou foi removida.';

export function mapHarvestApiError(error: unknown): MappedApiError {
  const body = extractApiErrorBody(error);

  if (body === null) {
    if (isNotFoundQueryError(error)) {
      return {
        code: 'RESOURCE_NOT_FOUND',
        message: HARVEST_NOT_FOUND_MESSAGE,
        fieldErrors: {}
      };
    }

    return {
      code: 'UNKNOWN_ERROR',
      message: 'Não foi possível concluir a operação. Tente novamente.',
      fieldErrors: {}
    };
  }

  const fieldErrors: Partial<Record<string, string>> = {};

  if (body.code === 'HARVEST_ALREADY_EXISTS') {
    fieldErrors.label = HARVEST_ALREADY_EXISTS_MESSAGE;
    return {
      code: body.code,
      message: HARVEST_ALREADY_EXISTS_MESSAGE,
      fieldErrors,
      requestId: body.requestId
    };
  }

  if (body.code === 'HARVEST_CROP_ALREADY_EXISTS') {
    fieldErrors.name = HARVEST_CROP_ALREADY_EXISTS_MESSAGE;
    return {
      code: body.code,
      message: HARVEST_CROP_ALREADY_EXISTS_MESSAGE,
      fieldErrors,
      requestId: body.requestId
    };
  }

  for (const detail of readFieldDetails(body.details)) {
    if (detail.field === 'body') {
      continue;
    }

    fieldErrors[detail.field] = detail.message;
  }

  if (body.code === 'RESOURCE_NOT_FOUND' || isNotFoundQueryError(error)) {
    return {
      code: body.code === 'RESOURCE_NOT_FOUND' ? body.code : 'RESOURCE_NOT_FOUND',
      message: body.message.length > 0 ? body.message : HARVEST_NOT_FOUND_MESSAGE,
      fieldErrors,
      requestId: body.requestId
    };
  }

  return {
    code: body.code,
    message: body.message,
    fieldErrors,
    requestId: body.requestId
  };
}

export {
  DOCUMENT_ALREADY_EXISTS_MESSAGE,
  INVALID_CPF_DOCUMENT_MESSAGE,
  INVALID_CNPJ_DOCUMENT_MESSAGE,
  INVALID_DOCUMENT_FORMAT_MESSAGE,
  INVALID_DOCUMENT_LENGTH_MESSAGE,
  INVALID_DOCUMENT_FALLBACK_MESSAGE,
  PRODUCER_NAME_BLANK_MESSAGE,
  PRODUCER_NOT_FOUND_MESSAGE,
  AREA_ALLOCATION_API_MESSAGE,
  HARVEST_ALREADY_EXISTS_MESSAGE,
  HARVEST_CROP_ALREADY_EXISTS_MESSAGE,
  HARVEST_NOT_FOUND_MESSAGE
};

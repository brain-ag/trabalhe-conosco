export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_DOCUMENT'
  | 'INVALID_FARM_AREAS'
  | 'DOCUMENT_ALREADY_EXISTS'
  | 'HARVEST_ALREADY_EXISTS'
  | 'HARVEST_CROP_ALREADY_EXISTS'
  | 'RESOURCE_NOT_FOUND'
  | 'RESOURCE_CONFLICT'
  | 'INTERNAL_ERROR'
  | 'SERVICE_NOT_READY';

export interface FieldErrorDetail {
  field: string;
  code: string;
  message: string;
}

export interface ApplicationErrorDetails {
  fields?: FieldErrorDetail[];
  [key: string]: unknown;
}

export class ApplicationError extends Error {
  readonly code: ErrorCode;
  readonly details?: ApplicationErrorDetails;

  constructor(
    code: ErrorCode,
    message: string,
    details?: ApplicationErrorDetails
  ) {
    super(message);
    this.name = 'ApplicationError';
    this.code = code;
    this.details = details;
  }
}

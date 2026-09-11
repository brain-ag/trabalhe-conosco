export type DocumentType = 'CPF' | 'CNPJ';

export interface ProducerResponse {
  id: string;
  documentType: DocumentType;
  document: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedProducerResponse {
  items: ProducerResponse[];
  meta: PaginationMeta;
}

export interface CreateProducerRequest {
  document: string;
  name: string;
}

export interface UpdateProducerRequest {
  document?: string;
  name?: string;
}

export interface ApiFieldErrorDetail {
  field: string;
  code: string;
  message: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp: string;
  requestId: string;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

export type ProducerFlashKind = 'created' | 'updated' | 'deleted';

export interface ProducerLocationState {
  flash?: {
    kind: ProducerFlashKind;
    message: string;
  };
}

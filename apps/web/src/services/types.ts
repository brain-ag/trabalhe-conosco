export type DocumentType = 'CPF' | 'CNPJ';

export interface ProducerResponse {
  id: string;
  documentType: DocumentType;
  document: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProducerListItem extends ProducerResponse {
  farms: string[];
  crops: string[];
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedProducerResponse {
  items: ProducerListItem[];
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

export interface FarmResponse {
  id: string;
  producerId: string;
  name: string;
  city: string;
  state: string;
  totalArea: string;
  agriculturalArea: string;
  vegetationArea: string;
  crops: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateFarmRequest {
  name: string;
  city: string;
  state: string;
  totalArea: string;
  agriculturalArea: string;
  vegetationArea: string;
}

export interface UpdateFarmRequest {
  name?: string;
  city?: string;
  state?: string;
  totalArea?: string;
  agriculturalArea?: string;
  vegetationArea?: string;
}

export type FarmFlashKind = 'created' | 'updated' | 'deleted';

export interface FarmLocationState {
  flash?: {
    kind: FarmFlashKind;
    message: string;
  };
}

export interface CropResponse {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface HarvestResponse {
  id: string;
  farmId: string;
  label: string;
  crops: CropResponse[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateHarvestRequest {
  label: string;
}

export interface UpdateHarvestRequest {
  label: string;
}

export interface AssociateCropRequest {
  name: string;
}

export interface DashboardTotals {
  farms: number;
  hectares: string;
}

export interface FarmsByStateItem {
  state: string;
  farms: number;
}

export interface CropOccurrenceItem {
  crop: string;
  occurrences: number;
}

export interface LandUseTotals {
  agriculturalArea: string;
  vegetationArea: string;
}

export interface DashboardResponse {
  totals: DashboardTotals;
  farmsByState: FarmsByStateItem[];
  crops: CropOccurrenceItem[];
  landUse: LandUseTotals;
}

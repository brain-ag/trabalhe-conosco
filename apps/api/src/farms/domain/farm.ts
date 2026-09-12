export interface Farm {
  id: string;
  producerId: string;
  name: string;
  city: string;
  state: string;
  totalArea: string;
  agriculturalArea: string;
  vegetationArea: string;
  /** Distinct crop names across all harvests on this farm. */
  crops: string[];
  createdAt: Date;
  updatedAt: Date;
}

export function normalizeFarmText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

export function normalizeFarmState(value: string): string {
  return normalizeFarmText(value).toLocaleUpperCase('pt-BR');
}

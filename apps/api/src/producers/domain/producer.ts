export interface Producer {
  id: string;
  document: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export function normalizeProducerName(name: string): string {
  return name.trim();
}

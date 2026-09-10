import { normalizeComparableKey, normalizeDisplayText } from './text-normalization';

export interface Crop {
  id: string;
  name: string;
  normalizedName: string;
  createdAt: Date;
  updatedAt: Date;
}

export function prepareCropName(raw: string): {
  displayName: string;
  normalizedName: string;
} {
  const displayName = normalizeDisplayText(raw);
  return {
    displayName,
    normalizedName: normalizeComparableKey(raw)
  };
}

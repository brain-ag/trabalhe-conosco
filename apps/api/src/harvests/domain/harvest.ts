import { Crop } from './crop';
import { normalizeComparableKey, normalizeDisplayText } from './text-normalization';

export interface Harvest {
  id: string;
  farmId: string;
  label: string;
  labelKey: string;
  createdAt: Date;
  updatedAt: Date;
  crops: Crop[];
}

export function prepareHarvestLabel(raw: string): {
  label: string;
  labelKey: string;
} {
  const label = normalizeDisplayText(raw);
  return {
    label,
    labelKey: normalizeComparableKey(raw)
  };
}

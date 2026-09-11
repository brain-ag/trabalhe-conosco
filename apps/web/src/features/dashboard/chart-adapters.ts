import type {
  CropOccurrenceItem,
  FarmsByStateItem,
  LandUseTotals
} from '../../services/types';
import { formatHectaresDisplay } from './format-hectares';

export interface DashboardChartItem {
  name: string;
  /** Visual magnitude for Recharts only — never used as authoritative display. */
  value: number;
  /** Authoritative label value shown in the textual list. */
  displayValue: string;
}

/**
 * Visual-only conversion of an API decimal string for pie geometry.
 * Display must always use the original string via `displayValue`.
 */
export function decimalStringToChartValue(raw: string): number {
  const trimmed = raw.trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(trimmed);

  if (match === null) {
    return 0;
  }

  const sign = match[1] === '-' ? -1 : 1;
  const integerPart = match[2] ?? '0';
  const fractionalPart = match[3] ?? '';
  const scale = fractionalPart.length;
  const digits = `${integerPart}${fractionalPart}`;

  try {
    const scaled = BigInt(digits);
    if (scale === 0) {
      const asNumber = Number(scaled);
      return Number.isFinite(asNumber) ? sign * asNumber : 0;
    }

    const divisor = 10 ** scale;
    const asNumber = Number(scaled) / divisor;
    return Number.isFinite(asNumber) ? sign * asNumber : 0;
  } catch {
    return 0;
  }
}

export function adaptFarmsByState(
  items: FarmsByStateItem[]
): DashboardChartItem[] {
  return items.map((item) => ({
    name: item.state,
    value: item.farms,
    displayValue: String(item.farms)
  }));
}

export function adaptCrops(items: CropOccurrenceItem[]): DashboardChartItem[] {
  return items.map((item) => ({
    name: item.crop,
    value: item.occurrences,
    displayValue: String(item.occurrences)
  }));
}

export function adaptLandUse(landUse: LandUseTotals): DashboardChartItem[] {
  const agriculturalVisual = decimalStringToChartValue(landUse.agriculturalArea);
  const vegetationVisual = decimalStringToChartValue(landUse.vegetationArea);

  if (agriculturalVisual === 0 && vegetationVisual === 0) {
    return [];
  }

  return [
    {
      name: 'Área agricultável',
      value: agriculturalVisual,
      displayValue: formatHectaresDisplay(landUse.agriculturalArea)
    },
    {
      name: 'Área de vegetação',
      value: vegetationVisual,
      displayValue: formatHectaresDisplay(landUse.vegetationArea)
    }
  ];
}

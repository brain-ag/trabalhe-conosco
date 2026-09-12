import type { HarvestResponse } from '../../services/types';

/**
 * Display label for a harvest under a "Safras" section heading.
 * Strips a leading "Safra " prefix so the year/label stands alone.
 */
export function formatHarvestDisplayLabel(label: string): string {
  const trimmed = label.trim();
  const withoutPrefix = trimmed.replace(/^safra\s+/i, '').trim();
  return withoutPrefix.length > 0 ? withoutPrefix : trimmed;
}

function extractYear(label: string): number | null {
  const year = /(\d{4})/.exec(label)?.[1];
  if (year === undefined) {
    return null;
  }

  return Number.parseInt(year, 10);
}

/** Newest year first; ties fall back to label descending. */
export function compareHarvestsNewestFirst(
  left: HarvestResponse,
  right: HarvestResponse
): number {
  const leftYear = extractYear(left.label);
  const rightYear = extractYear(right.label);

  if (leftYear !== null && rightYear !== null && leftYear !== rightYear) {
    return rightYear - leftYear;
  }

  if (leftYear !== null && rightYear === null) {
    return -1;
  }

  if (leftYear === null && rightYear !== null) {
    return 1;
  }

  return right.label.localeCompare(left.label, 'pt-BR');
}

export function sortHarvestsNewestFirst(
  harvests: HarvestResponse[]
): HarvestResponse[] {
  return [...harvests].sort(compareHarvestsNewestFirst);
}

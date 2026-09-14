/**
 * Exact non-negative decimal string helpers using scaled BigInt.
 * Does not use Number/float as authority for allocation decisions.
 */

/** Finite non-negative decimals with at most 2 fractional digits. */
export const FINITE_NON_NEGATIVE_DECIMAL_PATTERN =
  /^(0|[1-9][0-9]*)(\.[0-9]{1,2})?$/;

export const AREA_DECIMAL_MAX_FRACTION_DIGITS = 2;

export function isFiniteNonNegativeDecimalString(value: string): boolean {
  return FINITE_NON_NEGATIVE_DECIMAL_PATTERN.test(value);
}

interface ScaledDecimal {
  mantissa: bigint;
  scale: number;
}

function parseScaledDecimal(value: string): ScaledDecimal | null {
  if (!isFiniteNonNegativeDecimalString(value)) {
    return null;
  }

  const [wholePart, fractionPart = ''] = value.split('.');
  const digits = `${wholePart ?? '0'}${fractionPart}`;
  return {
    mantissa: BigInt(digits.length === 0 ? '0' : digits),
    scale: fractionPart.length
  };
}

function alignMantissa(value: ScaledDecimal, targetScale: number): bigint {
  const factor = 10n ** BigInt(targetScale - value.scale);
  return value.mantissa * factor;
}

/**
 * Returns true when agricultural + vegetation > total.
 * Returns null when any value is not a finite non-negative decimal string.
 */
export function isAreaAllocationExceeded(
  totalArea: string,
  agriculturalArea: string,
  vegetationArea: string
): boolean | null {
  const total = parseScaledDecimal(totalArea);
  const agricultural = parseScaledDecimal(agriculturalArea);
  const vegetation = parseScaledDecimal(vegetationArea);

  if (total === null || agricultural === null || vegetation === null) {
    return null;
  }

  const scale = Math.max(total.scale, agricultural.scale, vegetation.scale);
  const totalMantissa = alignMantissa(total, scale);
  const usedMantissa =
    alignMantissa(agricultural, scale) + alignMantissa(vegetation, scale);

  return usedMantissa > totalMantissa;
}

function formatScaledDecimal(value: ScaledDecimal): string {
  if (value.scale === 0) {
    return value.mantissa.toString();
  }

  const digits = value.mantissa.toString().padStart(value.scale + 1, '0');
  const whole = digits.slice(0, -value.scale);
  const fraction = digits.slice(-value.scale).replace(/0+$/, '');
  return fraction.length === 0 ? whole : `${whole}.${fraction}`;
}

/** Exact sum of two non-negative decimal strings, or null if invalid. */
export function addDecimalStrings(left: string, right: string): string | null {
  const a = parseScaledDecimal(left);
  const b = parseScaledDecimal(right);
  if (a === null || b === null) {
    return null;
  }

  const scale = Math.max(a.scale, b.scale);
  return formatScaledDecimal({
    mantissa: alignMantissa(a, scale) + alignMantissa(b, scale),
    scale
  });
}

/**
 * Exact difference left - right for non-negative decimals.
 * Returns null when invalid or when the result would be negative.
 */
export function subtractDecimalStrings(
  left: string,
  right: string
): string | null {
  const a = parseScaledDecimal(left);
  const b = parseScaledDecimal(right);
  if (a === null || b === null) {
    return null;
  }

  const scale = Math.max(a.scale, b.scale);
  const leftMantissa = alignMantissa(a, scale);
  const rightMantissa = alignMantissa(b, scale);
  if (rightMantissa > leftMantissa) {
    return null;
  }

  return formatScaledDecimal({
    mantissa: leftMantissa - rightMantissa,
    scale
  });
}

export type AreaFieldName =
  | 'totalArea'
  | 'agriculturalArea'
  | 'vegetationArea';

export interface AreaUsageSummary {
  usedArea: string;
  remainingArea: string;
  excessArea: string | null;
  isExceeded: boolean;
  /** Percentage of total with one decimal place, e.g. "91,7". */
  usedPercentDisplay: string;
  agriculturalPercentDisplay: string;
  vegetationPercentDisplay: string;
  remainingPercentDisplay: string;
}

function formatPercentTenths(tenths: bigint): string {
  const whole = tenths / 10n;
  const fraction = tenths % 10n;
  return `${whole.toString()},${fraction.toString()}`;
}

/**
 * (part / total) * 100 with one decimal place, half-up, using scaled BigInt.
 * Returns "0,0" when total is zero.
 */
export function formatSharePercentDisplay(
  part: string,
  total: string
): string | null {
  const partScaled = parseScaledDecimal(part);
  const totalScaled = parseScaledDecimal(total);
  if (partScaled === null || totalScaled === null) {
    return null;
  }

  const scale = Math.max(partScaled.scale, totalScaled.scale);
  const partMantissa = alignMantissa(partScaled, scale);
  const totalMantissa = alignMantissa(totalScaled, scale);

  if (totalMantissa === 0n) {
    return '0,0';
  }

  // (part * 1000 + total/2) / total → tenths of a percent, half-up
  const tenths =
    (partMantissa * 1000n + totalMantissa / 2n) / totalMantissa;
  return formatPercentTenths(tenths);
}

/**
 * Derived display-only usage of farm areas. Backend remains authoritative.
 */
export function computeAreaUsageSummary(
  totalArea: string,
  agriculturalArea: string,
  vegetationArea: string
): AreaUsageSummary | null {
  const usedArea = addDecimalStrings(agriculturalArea, vegetationArea);
  if (usedArea === null) {
    return null;
  }

  const exceeded = isAreaAllocationExceeded(
    totalArea,
    agriculturalArea,
    vegetationArea
  );
  if (exceeded === null) {
    return null;
  }

  const remainingArea = exceeded
    ? '0'
    : (subtractDecimalStrings(totalArea, usedArea) ?? '0');

  const excessArea = exceeded
    ? subtractDecimalStrings(usedArea, totalArea)
    : null;

  const usedPercentDisplay =
    formatSharePercentDisplay(usedArea, totalArea) ?? '0,0';
  const agriculturalPercentDisplay =
    formatSharePercentDisplay(agriculturalArea, totalArea) ?? '0,0';
  const vegetationPercentDisplay =
    formatSharePercentDisplay(vegetationArea, totalArea) ?? '0,0';
  const remainingPercentDisplay =
    formatSharePercentDisplay(remainingArea, totalArea) ?? '0,0';

  return {
    usedArea,
    remainingArea,
    excessArea,
    isExceeded: exceeded,
    usedPercentDisplay,
    agriculturalPercentDisplay,
    vegetationPercentDisplay,
    remainingPercentDisplay
  };
}

export function buildAreaAllocationErrorMessage(
  totalArea: string,
  agriculturalArea: string,
  vegetationArea: string
): string | null {
  const summary = computeAreaUsageSummary(
    totalArea,
    agriculturalArea,
    vegetationArea
  );
  if (!summary?.isExceeded) {
    return null;
  }

  const excess = summary.excessArea;
  if (excess !== null) {
    return `As áreas excedem a área total em ${excess} ha.`;
  }

  return `A soma das áreas agricultável e de vegetação é ${summary.usedArea} ha e ultrapassa a área total da propriedade, que é ${totalArea} ha.`;
}

/**
 * When exactly two area fields are filled and one is empty, compute the empty
 * field from agricultural + vegetation <= totalArea.
 */
export function suggestMissingArea(
  values: Record<AreaFieldName, string>
): { field: AreaFieldName; value: string } | null {
  const total = values.totalArea.trim();
  const agricultural = values.agriculturalArea.trim();
  const vegetation = values.vegetationArea.trim();

  const filled = [
    total.length > 0,
    agricultural.length > 0,
    vegetation.length > 0
  ].filter(Boolean).length;

  if (filled !== 2) {
    return null;
  }

  if (total.length === 0) {
    const sum = addDecimalStrings(agricultural, vegetation);
    return sum === null ? null : { field: 'totalArea', value: sum };
  }

  if (agricultural.length === 0) {
    const remainder = subtractDecimalStrings(total, vegetation);
    return remainder === null
      ? null
      : { field: 'agriculturalArea', value: remainder };
  }

  if (vegetation.length === 0) {
    const remainder = subtractDecimalStrings(total, agricultural);
    return remainder === null
      ? null
      : { field: 'vegetationArea', value: remainder };
  }

  return null;
}

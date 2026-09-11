/**
 * Exact non-negative decimal string helpers using scaled BigInt.
 * Does not use Number/float as authority for allocation decisions.
 */

export const FINITE_NON_NEGATIVE_DECIMAL_PATTERN =
  /^(0|[1-9][0-9]*)(\.[0-9]+)?$/;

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

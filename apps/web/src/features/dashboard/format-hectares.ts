/**
 * Formats an authoritative API decimal string for display.
 * Caps fractional digits at 2 (half-up) without using Number/parseFloat.
 */

const DISPLAY_FRACTION_DIGITS = 2;

function roundDecimalStringToScale(
  value: string,
  scale: number
): string | null {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value.trim());
  if (match === null) {
    return null;
  }

  const sign = match[1] ?? '';
  const whole = match[2] ?? '0';
  const fraction = match[3] ?? '';

  if (fraction.length <= scale) {
    const padded = fraction.padEnd(scale, '0');
    const trimmedFraction = padded.replace(/0+$/, '');
    return trimmedFraction.length === 0
      ? `${sign}${whole}`
      : `${sign}${whole}.${trimmedFraction}`;
  }

  const keep = fraction.slice(0, scale);
  const nextDigit = Number(fraction.charAt(scale));
  let mantissa = BigInt(`${whole}${keep}`);
  if (nextDigit >= 5) {
    mantissa += 1n;
  }

  const digits = mantissa.toString().padStart(scale + 1, '0');
  const roundedWhole = digits.slice(0, -scale) || '0';
  const roundedFraction = digits.slice(-scale).replace(/0+$/, '');

  return roundedFraction.length === 0
    ? `${sign}${roundedWhole}`
    : `${sign}${roundedWhole}.${roundedFraction}`;
}

export function formatHectaresDisplay(hectares: string): string {
  const trimmed = hectares.trim();
  const rounded = roundDecimalStringToScale(trimmed, DISPLAY_FRACTION_DIGITS);
  if (rounded === null) {
    return `${trimmed} ha`;
  }

  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(rounded);
  if (match === null) {
    return `${rounded} ha`;
  }

  const sign = match[1] ?? '';
  const integerPart = match[2] ?? '0';
  const fractionalPart = match[3];
  const groupedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  if (fractionalPart !== undefined && fractionalPart.length > 0) {
    return `${sign}${groupedInteger},${fractionalPart} ha`;
  }

  return `${sign}${groupedInteger} ha`;
}

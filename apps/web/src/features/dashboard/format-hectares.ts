/**
 * Formats an authoritative API decimal string for display.
 * Does not use Number/parseFloat; preserves fractional digits exactly.
 */
export function formatHectaresDisplay(hectares: string): string {
  const trimmed = hectares.trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(trimmed);

  if (match === null) {
    return `${trimmed} ha`;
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

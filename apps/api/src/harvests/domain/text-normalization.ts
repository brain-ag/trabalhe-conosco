/**
 * Conservative text normalization for harvest labels and crop catalog keys.
 * NFC + trim + collapse spaces; comparable keys are case-insensitive.
 * Accents and punctuation are preserved (never stripped).
 */
export function normalizeDisplayText(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function normalizeComparableKey(value: string): string {
  return normalizeDisplayText(value).toLocaleLowerCase('und');
}

import { prepareCropName } from './crop';
import { prepareHarvestLabel } from './harvest';
import { normalizeComparableKey, normalizeDisplayText } from './text-normalization';

describe('crop and harvest text normalization', () => {
  it('applies NFC, trim, and collapsed spaces for display text', () => {
    const nfcCafe = 'Cafe\u0301'.normalize('NFC');
    expect(normalizeDisplayText('  Soja   Verde  ')).toBe('Soja Verde');
    expect(normalizeDisplayText('Cafe\u0301')).toBe(nfcCafe);
  });

  it('builds case-insensitive comparable keys without stripping accents', () => {
    expect(normalizeComparableKey('  SOJA  ')).toBe('soja');
    expect(normalizeComparableKey('Soja')).toBe(normalizeComparableKey(' soja '));
    expect(normalizeComparableKey('Café')).toBe('café');
    expect(normalizeComparableKey('Cafe')).not.toBe(normalizeComparableKey('Café'));
  });

  it('prepares crop display name and normalized key', () => {
    expect(prepareCropName('  Soja  ')).toEqual({
      displayName: 'Soja',
      normalizedName: 'soja'
    });
  });

  it('prepares harvest label and labelKey', () => {
    expect(prepareHarvestLabel('  Safra  2021  ')).toEqual({
      label: 'Safra 2021',
      labelKey: 'safra 2021'
    });
  });
});

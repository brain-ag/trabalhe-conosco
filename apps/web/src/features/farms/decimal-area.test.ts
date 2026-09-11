import {
  isAreaAllocationExceeded,
  isFiniteNonNegativeDecimalString
} from './decimal-area';

describe('decimal-area', () => {
  describe('isFiniteNonNegativeDecimalString', () => {
    it.each(['0', '1', '1250', '1250.50', '0.01', '10.0'])(
      'accepts %s',
      (value) => {
        expect(isFiniteNonNegativeDecimalString(value)).toBe(true);
      }
    );

    it.each(['', ' ', '-1', '1,5', '01', '1.', '.5', '1e3', 'NaN', 'Infinity'])(
      'rejects %s',
      (value) => {
        expect(isFiniteNonNegativeDecimalString(value)).toBe(false);
      }
    );
  });

  describe('isAreaAllocationExceeded', () => {
    it('returns false when allocation fits', () => {
      expect(isAreaAllocationExceeded('100.50', '40.25', '60.25')).toBe(false);
      expect(isAreaAllocationExceeded('10', '4', '6')).toBe(false);
      expect(isAreaAllocationExceeded('1.00', '0.40', '0.60')).toBe(false);
    });

    it('returns true when allocation exceeds total with mixed scales', () => {
      expect(isAreaAllocationExceeded('100', '50.1', '50')).toBe(true);
      expect(isAreaAllocationExceeded('10.00', '5.001', '5')).toBe(true);
    });

    it('returns null when any value is not parseable', () => {
      expect(isAreaAllocationExceeded('100', '50', 'x')).toBeNull();
      expect(isAreaAllocationExceeded('10,5', '1', '1')).toBeNull();
      expect(isAreaAllocationExceeded('', '1', '1')).toBeNull();
    });

    it('does not use float rounding for exact comparison', () => {
      expect(isAreaAllocationExceeded('0.3', '0.1', '0.2')).toBe(false);
      expect(isAreaAllocationExceeded('0.3', '0.2', '0.2')).toBe(true);
    });
  });
});

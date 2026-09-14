import {
  addDecimalStrings,
  buildAreaAllocationErrorMessage,
  computeAreaUsageSummary,
  formatSharePercentDisplay,
  isAreaAllocationExceeded,
  isFiniteNonNegativeDecimalString,
  subtractDecimalStrings,
  suggestMissingArea
} from './decimal-area';

describe('decimal-area', () => {
  describe('isFiniteNonNegativeDecimalString', () => {
    it.each(['0', '1', '1250', '1250.50', '0.01', '10.0', '10.00'])(
      'accepts %s',
      (value) => {
        expect(isFiniteNonNegativeDecimalString(value)).toBe(true);
      }
    );

    it.each([
      '',
      ' ',
      '-1',
      '1,5',
      '01',
      '1.',
      '.5',
      '1e3',
      'NaN',
      'Infinity',
      '200.2012',
      '5.001',
      '1.234'
    ])('rejects %s', (value) => {
      expect(isFiniteNonNegativeDecimalString(value)).toBe(false);
    });
  });

  describe('isAreaAllocationExceeded', () => {
    it('returns false when allocation fits', () => {
      expect(isAreaAllocationExceeded('100.50', '40.25', '60.25')).toBe(false);
      expect(isAreaAllocationExceeded('10', '4', '6')).toBe(false);
      expect(isAreaAllocationExceeded('1.00', '0.40', '0.60')).toBe(false);
    });

    it('returns true when allocation exceeds total with mixed scales', () => {
      expect(isAreaAllocationExceeded('100', '50.1', '50')).toBe(true);
      expect(isAreaAllocationExceeded('10.00', '5.01', '5')).toBe(true);
    });

    it('returns null when any value is not parseable', () => {
      expect(isAreaAllocationExceeded('100', '50', 'x')).toBeNull();
      expect(isAreaAllocationExceeded('10,5', '1', '1')).toBeNull();
      expect(isAreaAllocationExceeded('', '1', '1')).toBeNull();
      expect(isAreaAllocationExceeded('10.00', '5.001', '5')).toBeNull();
    });

    it('does not use float rounding for exact comparison', () => {
      expect(isAreaAllocationExceeded('0.3', '0.1', '0.2')).toBe(false);
      expect(isAreaAllocationExceeded('0.3', '0.2', '0.2')).toBe(true);
    });
  });

  describe('addDecimalStrings / subtractDecimalStrings', () => {
    it('adds and subtracts without float drift', () => {
      expect(addDecimalStrings('0.1', '0.2')).toBe('0.3');
      expect(subtractDecimalStrings('100.50', '40.25')).toBe('60.25');
      expect(subtractDecimalStrings('10', '4')).toBe('6');
    });

    it('returns null for invalid or negative results', () => {
      expect(addDecimalStrings('1', 'x')).toBeNull();
      expect(subtractDecimalStrings('1', '2')).toBeNull();
    });
  });

  describe('suggestMissingArea', () => {
    it('fills vegetation when total and agricultural are present', () => {
      expect(
        suggestMissingArea({
          totalArea: '100.50',
          agriculturalArea: '40.25',
          vegetationArea: ''
        })
      ).toEqual({ field: 'vegetationArea', value: '60.25' });
    });

    it('fills agricultural when total and vegetation are present', () => {
      expect(
        suggestMissingArea({
          totalArea: '10',
          agriculturalArea: '',
          vegetationArea: '4'
        })
      ).toEqual({ field: 'agriculturalArea', value: '6' });
    });

    it('fills total when agricultural and vegetation are present', () => {
      expect(
        suggestMissingArea({
          totalArea: '',
          agriculturalArea: '40.25',
          vegetationArea: '60.25'
        })
      ).toEqual({ field: 'totalArea', value: '100.5' });
    });

    it('does nothing unless exactly one field is empty', () => {
      expect(
        suggestMissingArea({
          totalArea: '10',
          agriculturalArea: '4',
          vegetationArea: '6'
        })
      ).toBeNull();
      expect(
        suggestMissingArea({
          totalArea: '10',
          agriculturalArea: '',
          vegetationArea: ''
        })
      ).toBeNull();
    });
  });

  describe('computeAreaUsageSummary / formatSharePercentDisplay', () => {
    it('computes used, remaining and percentages for display', () => {
      expect(
        computeAreaUsageSummary('480.75', '320.50', '120.25')
      ).toEqual({
        usedArea: '440.75',
        remainingArea: '40',
        excessArea: null,
        isExceeded: false,
        usedPercentDisplay: '91,7',
        agriculturalPercentDisplay: '66,7',
        vegetationPercentDisplay: '25,0',
        remainingPercentDisplay: '8,3'
      });
    });

    it('reports excess when allocation exceeds total', () => {
      expect(computeAreaUsageSummary('480.75', '300', '200')).toEqual({
        usedArea: '500',
        remainingArea: '0',
        excessArea: '19.25',
        isExceeded: true,
        usedPercentDisplay: '104,0',
        agriculturalPercentDisplay: '62,4',
        vegetationPercentDisplay: '41,6',
        remainingPercentDisplay: '0,0'
      });
    });

    it('builds a clear excess message', () => {
      expect(
        buildAreaAllocationErrorMessage('480.75', '300', '200')
      ).toBe('As áreas excedem a área total em 19.25 ha.');
    });

    it('returns null when values are not parseable', () => {
      expect(computeAreaUsageSummary('10', '4', 'x')).toBeNull();
      expect(formatSharePercentDisplay('1', 'x')).toBeNull();
    });
  });
});

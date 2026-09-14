import { ApplicationError } from '../../platform/errors/application.error';
import { assertValidFarmAreas } from './farm-areas';

describe('assertValidFarmAreas', () => {
  it('accepts equal allocation and returns canonical strings', () => {
    expect(
      assertValidFarmAreas({
        totalArea: '100.50',
        agriculturalArea: '60.25',
        vegetationArea: '40.25'
      })
    ).toEqual({
      totalArea: '100.5',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    });
  });

  it('accepts allocation below total', () => {
    expect(
      assertValidFarmAreas({
        totalArea: '100',
        agriculturalArea: '40',
        vegetationArea: '30'
      })
    ).toEqual({
      totalArea: '100',
      agriculturalArea: '40',
      vegetationArea: '30'
    });
  });

  it('rejects allocation above total', () => {
    expect(() =>
      assertValidFarmAreas({
        totalArea: '100',
        agriculturalArea: '70',
        vegetationArea: '40'
      })
    ).toThrow(ApplicationError);

    try {
      assertValidFarmAreas({
        totalArea: '100',
        agriculturalArea: '70',
        vegetationArea: '40'
      });
    } catch (error) {
      expect(error).toBeInstanceOf(ApplicationError);
      expect((error as ApplicationError).code).toBe('INVALID_FARM_AREAS');
    }
  });

  it('rejects negative, non-finite, malformed, and over-precise values', () => {
    for (const invalid of [
      '-1',
      'NaN',
      'Infinity',
      '01.0',
      '1e2',
      '',
      'abc',
      '200.2012',
      '5.001'
    ]) {
      expect(() =>
        assertValidFarmAreas({
          totalArea: invalid,
          agriculturalArea: '0',
          vegetationArea: '0'
        })
      ).toThrow(ApplicationError);
    }
  });
});

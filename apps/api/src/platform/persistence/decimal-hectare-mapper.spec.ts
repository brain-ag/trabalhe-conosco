import {
  fromFarmAreaDecimals,
  fromPersistenceDecimal,
  InvalidDecimalStringError,
  toFarmAreaDecimals,
  toPersistenceDecimal
} from './decimal-hectare-mapper';

describe('decimal-hectare-mapper', () => {
  it('maps validated hectare strings to Prisma.Decimal and back', () => {
    const decimals = toFarmAreaDecimals({
      totalArea: '100.50',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    });

    expect(fromPersistenceDecimal(decimals.totalArea)).toBe('100.5');
    expect(fromFarmAreaDecimals(decimals)).toEqual({
      totalArea: '100.5',
      agriculturalArea: '60.25',
      vegetationArea: '40.25'
    });
  });

  it('rejects non-finite and invalid decimal strings before persistence', () => {
    expect(() => toPersistenceDecimal('-1')).toThrow(InvalidDecimalStringError);
    expect(() => toPersistenceDecimal('NaN')).toThrow(InvalidDecimalStringError);
    expect(() => toPersistenceDecimal('Infinity')).toThrow(InvalidDecimalStringError);
    expect(() => toPersistenceDecimal('01.0')).toThrow(InvalidDecimalStringError);
  });
});

import { Prisma } from '@prisma/client';

const FINITE_DECIMAL_PATTERN = /^(0|[1-9][0-9]*)(\.[0-9]+)?$/;

export class InvalidDecimalStringError extends Error {
  constructor(value: string) {
    super(`Invalid decimal hectare string: ${value}`);
    this.name = 'InvalidDecimalStringError';
  }
}

/**
 * Domain-facing persistence boundary: hectares cross this adapter as
 * validated decimal strings. Prisma.Decimal stays inside persistence only.
 */
export function toPersistenceDecimal(value: string): Prisma.Decimal {
  if (!FINITE_DECIMAL_PATTERN.test(value)) {
    throw new InvalidDecimalStringError(value);
  }

  return new Prisma.Decimal(value);
}

export function fromPersistenceDecimal(value: Prisma.Decimal): string {
  return value.toFixed();
}

export interface FarmAreaStrings {
  totalArea: string;
  agriculturalArea: string;
  vegetationArea: string;
}

export interface FarmAreaDecimals {
  totalArea: Prisma.Decimal;
  agriculturalArea: Prisma.Decimal;
  vegetationArea: Prisma.Decimal;
}

export function toFarmAreaDecimals(areas: FarmAreaStrings): FarmAreaDecimals {
  return {
    totalArea: toPersistenceDecimal(areas.totalArea),
    agriculturalArea: toPersistenceDecimal(areas.agriculturalArea),
    vegetationArea: toPersistenceDecimal(areas.vegetationArea)
  };
}

export function fromFarmAreaDecimals(areas: FarmAreaDecimals): FarmAreaStrings {
  return {
    totalArea: fromPersistenceDecimal(areas.totalArea),
    agriculturalArea: fromPersistenceDecimal(areas.agriculturalArea),
    vegetationArea: fromPersistenceDecimal(areas.vegetationArea)
  };
}

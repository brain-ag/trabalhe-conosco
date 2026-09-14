import Decimal from 'decimal.js';
import { ApplicationError } from '../../platform/errors/application.error';

/** Finite non-negative decimals with at most 2 fractional digits. */
const FINITE_DECIMAL_PATTERN = /^(0|[1-9][0-9]*)(\.[0-9]{1,2})?$/;

export interface FarmAreas {
  totalArea: string;
  agriculturalArea: string;
  vegetationArea: string;
}

function parseArea(value: string, field: string): Decimal {
  if (!FINITE_DECIMAL_PATTERN.test(value)) {
    throw new ApplicationError(
      'INVALID_FARM_AREAS',
      'Farm areas must be finite non-negative decimal strings with at most 2 fractional digits',
      {
        fields: [
          {
            field,
            code: 'INVALID_DECIMAL',
            message:
              'Must be a finite non-negative decimal string with at most 2 fractional digits'
          }
        ]
      }
    );
  }

  return new Decimal(value);
}

/**
 * Validates hectare strings and enforces agricultural + vegetation <= total.
 * Returns canonical decimal strings without importing Prisma types.
 */
export function assertValidFarmAreas(areas: FarmAreas): FarmAreas {
  const totalArea = parseArea(areas.totalArea, 'totalArea');
  const agriculturalArea = parseArea(areas.agriculturalArea, 'agriculturalArea');
  const vegetationArea = parseArea(areas.vegetationArea, 'vegetationArea');

  if (agriculturalArea.plus(vegetationArea).greaterThan(totalArea)) {
    throw new ApplicationError(
      'INVALID_FARM_AREAS',
      'Agricultural area plus vegetation area must not exceed total area',
      {
        fields: [
          {
            field: 'areas',
            code: 'AREA_ALLOCATION',
            message:
              'agriculturalArea + vegetationArea must be less than or equal to totalArea'
          }
        ]
      }
    );
  }

  return {
    totalArea: totalArea.toFixed(),
    agriculturalArea: agriculturalArea.toFixed(),
    vegetationArea: vegetationArea.toFixed()
  };
}

import {
  adaptCrops,
  adaptFarmsByState,
  adaptLandUse,
  decimalStringToChartValue
} from './chart-adapters';

describe('chart-adapters', () => {
  it('adapts farms by state with authoritative display values', () => {
    expect(
      adaptFarmsByState([
        { state: 'SP', farms: 2 },
        { state: 'MG', farms: 1 }
      ])
    ).toEqual([
      { name: 'SP', value: 2, displayValue: '2' },
      { name: 'MG', value: 1, displayValue: '1' }
    ]);
  });

  it('adapts crop occurrences without recalculating', () => {
    expect(
      adaptCrops([
        { crop: 'Soja', occurrences: 2 },
        { crop: 'Milho', occurrences: 1 }
      ])
    ).toEqual([
      { name: 'Soja', value: 2, displayValue: '2' },
      { name: 'Milho', value: 1, displayValue: '1' }
    ]);
  });

  it('returns empty land-use items when both areas are zero', () => {
    expect(
      adaptLandUse({ agriculturalArea: '0', vegetationArea: '0' })
    ).toEqual([]);
  });

  it('keeps land-use display strings authoritative while converting visuals', () => {
    const items = adaptLandUse({
      agriculturalArea: '97.25',
      vegetationArea: '63.75'
    });

    expect(items).toEqual([
      {
        name: 'Área agricultável',
        value: 97.25,
        displayValue: '97,25 ha'
      },
      {
        name: 'Área de vegetação',
        value: 63.75,
        displayValue: '63,75 ha'
      }
    ]);
    expect(decimalStringToChartValue('1500.75')).toBe(1500.75);
  });
});

import {
  formatHarvestDisplayLabel,
  sortHarvestsNewestFirst
} from './harvest-display';
import { buildHarvest } from '../../test/api-mocks';

describe('harvest-display', () => {
  describe('formatHarvestDisplayLabel', () => {
    it('strips a leading Safra prefix', () => {
      expect(formatHarvestDisplayLabel('Safra 2023')).toBe('2023');
      expect(formatHarvestDisplayLabel('safra 2021/22')).toBe('2021/22');
    });

    it('keeps labels without the prefix', () => {
      expect(formatHarvestDisplayLabel('2024')).toBe('2024');
      expect(formatHarvestDisplayLabel('Verão 2022')).toBe('Verão 2022');
    });
  });

  describe('sortHarvestsNewestFirst', () => {
    it('orders by extracted year descending', () => {
      const harvests = [
        buildHarvest({ id: '1', label: 'Safra 2021' }),
        buildHarvest({ id: '2', label: 'Safra 2023' }),
        buildHarvest({ id: '3', label: 'Safra 2022' })
      ];

      expect(sortHarvestsNewestFirst(harvests).map((item) => item.label)).toEqual([
        'Safra 2023',
        'Safra 2022',
        'Safra 2021'
      ]);
    });
  });
});

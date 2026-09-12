import {
  clearMunicipalityCache,
  fetchMunicipalitiesByState,
  filterMunicipalities,
  normalizeCitySearch
} from './ibge-cities';
import { jsonResponse } from '../../test/api-mocks';

describe('ibge-cities', () => {
  afterEach(() => {
    clearMunicipalityCache();
    jest.restoreAllMocks();
  });

  describe('normalizeCitySearch / filterMunicipalities', () => {
    it('filters ignoring accents and case', () => {
      const cities = ['São Paulo', 'Santos', 'Campinas', 'Ribeirão Preto'];
      expect(normalizeCitySearch('São')).toBe('sao');
      expect(filterMunicipalities(cities, 'sao', 10)).toEqual(['São Paulo']);
      expect(filterMunicipalities(cities, 'ribeirao', 10)).toEqual([
        'Ribeirão Preto'
      ]);
      expect(filterMunicipalities(cities, '', 2)).toEqual([
        'São Paulo',
        'Santos'
      ]);
    });
  });

  describe('fetchMunicipalitiesByState', () => {
    it('fetches, sorts, caches by UF, and retries after failure', async () => {
      const fetchMock = jest
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(
          await jsonResponse([
            { id: 2, nome: 'Uberaba' },
            { id: 1, nome: 'Belo Horizonte' }
          ])
        );

      await expect(fetchMunicipalitiesByState('mg')).resolves.toEqual([
        'Belo Horizonte',
        'Uberaba'
      ]);
      await expect(fetchMunicipalitiesByState('MG')).resolves.toEqual([
        'Belo Horizonte',
        'Uberaba'
      ]);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const firstArg = fetchMock.mock.calls[0]?.[0];
      const firstUrl =
        typeof firstArg === 'string'
          ? firstArg
          : firstArg instanceof Request
            ? firstArg.url
            : '';
      expect(firstUrl).toContain('/estados/MG/municipios');

      clearMunicipalityCache();
      fetchMock.mockRejectedValueOnce(new Error('network'));
      await expect(fetchMunicipalitiesByState('MG')).rejects.toThrow('network');

      fetchMock.mockResolvedValueOnce(
        await jsonResponse([{ id: 1, nome: 'Uberaba' }])
      );
      await expect(fetchMunicipalitiesByState('MG')).resolves.toEqual([
        'Uberaba'
      ]);
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });
  });
});

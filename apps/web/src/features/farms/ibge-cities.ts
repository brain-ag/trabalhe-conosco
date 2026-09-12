const IBGE_MUNICIPALITIES_URL =
  'https://servicodados.ibge.gov.br/api/v1/localidades/estados';

interface IbgeMunicipality {
  id: number;
  nome: string;
}

const cache = new Map<string, Promise<string[]>>();

/** Clears in-memory IBGE municipality cache (tests / retry). */
export function clearMunicipalityCache(): void {
  cache.clear();
}

export function normalizeCitySearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

export function filterMunicipalities(
  cities: string[],
  query: string,
  limit = 20
): string[] {
  const normalizedQuery = normalizeCitySearch(query.trim());
  const filtered =
    normalizedQuery.length === 0
      ? cities
      : cities.filter((city) =>
          normalizeCitySearch(city).includes(normalizedQuery)
        );

  return filtered.slice(0, limit);
}

/**
 * Fetches municipality names for a Brazilian UF from IBGE.
 * Results are cached per UF for the lifetime of the page session.
 */
export async function fetchMunicipalitiesByState(
  uf: string
): Promise<string[]> {
  const code = uf.trim().toUpperCase();
  if (code.length === 0) {
    return [];
  }

  const cached = cache.get(code);
  if (cached !== undefined) {
    return cached;
  }

  const request = (async () => {
    const response = await fetch(
      `${IBGE_MUNICIPALITIES_URL}/${encodeURIComponent(code)}/municipios`
    );

    if (!response.ok) {
      throw new Error(
        `Falha ao carregar municípios do IBGE (${String(response.status)}).`
      );
    }

    const payload = (await response.json()) as unknown;
    if (!Array.isArray(payload)) {
      throw new Error('Resposta inválida do IBGE.');
    }

    const names = payload
      .map((item) => {
        if (
          typeof item === 'object' &&
          item !== null &&
          'nome' in item &&
          typeof (item as IbgeMunicipality).nome === 'string'
        ) {
          return (item as IbgeMunicipality).nome.trim();
        }
        return '';
      })
      .filter((name) => name.length > 0);

    return [...new Set(names)].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  })();

  cache.set(code, request);

  try {
    return await request;
  } catch (error) {
    cache.delete(code);
    throw error;
  }
}

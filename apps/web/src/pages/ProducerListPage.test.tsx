import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import type { DashboardResponse } from '../services/types';
import { buildProducer, jsonResponse } from '../test/api-mocks';
import { renderWithProviders } from '../test/render';
import { requestUrl } from '../test/request-url';

function buildDashboard(
  overrides: Partial<DashboardResponse> = {}
): DashboardResponse {
  return {
    totals: { farms: 0, hectares: '0' },
    farmsByState: [],
    crops: [
      { crop: 'Milho', occurrences: 1 },
      { crop: 'Soja', occurrences: 2 }
    ],
    landUse: { agriculturalArea: '0', vegetationArea: '0' },
    ...overrides
  };
}

function mockProducersAndDashboard(
  producersResponse: (url: string) => Promise<Response>,
  dashboard: DashboardResponse = buildDashboard()
) {
  return jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = requestUrl(input);
    if (url.includes('/dashboard')) {
      return jsonResponse(dashboard);
    }
    return producersResponse(url);
  });
}

describe('ProducerListPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows loading then populated producers', async () => {
    let resolveList: ((value: Response) => void) | undefined;
    const listPromise = new Promise<Response>((resolve) => {
      resolveList = resolve;
    });

    mockProducersAndDashboard(() => listPromise);

    renderWithProviders(<AppRoutes />, { route: '/producers' });

    expect(screen.getByText('Carregando produtores…')).toBeInTheDocument();

    resolveList?.(
      await jsonResponse({
        items: [buildProducer()],
        meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 }
      })
    );

    expect(await screen.findByText('Maria Souza')).toBeInTheDocument();
    expect(screen.getByText('CPF 390.533.447-05')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver' })).toHaveAttribute(
      'href',
      '/producers/11111111-1111-4111-8111-111111111111'
    );
  });

  it('shows empty state with create action', async () => {
    mockProducersAndDashboard(() =>
      jsonResponse({
        items: [],
        meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 }
      })
    );

    renderWithProviders(<AppRoutes />, { route: '/producers' });

    expect(
      await screen.findByRole('heading', { name: 'Nenhum produtor cadastrado' })
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: 'Novo produtor' }).length
    ).toBeGreaterThan(0);
  });

  it('shows error state with retry', async () => {
    const fetchMock = mockProducersAndDashboard(() =>
      Promise.reject(new Error('network'))
    );

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers' });

    expect(
      await screen.findByRole('heading', { name: 'Falha ao carregar' })
    ).toBeInTheDocument();

    fetchMock.mockImplementation((input) => {
      const url = requestUrl(input);
      if (url.includes('/dashboard')) {
        return jsonResponse(buildDashboard());
      }
      return jsonResponse({
        items: [buildProducer({ name: 'Após retry' })],
        meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 }
      });
    });

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Após retry')).toBeInTheDocument();
  });

  it('paginates with previous and next controls', async () => {
    const fetchMock = mockProducersAndDashboard((url) => {
      if (url.includes('page=2')) {
        return jsonResponse({
          items: [
            buildProducer({
              id: '22222222-2222-4222-8222-222222222222',
              name: 'Página Dois'
            })
          ],
          meta: { page: 2, pageSize: 20, totalItems: 21, totalPages: 2 }
        });
      }

      return jsonResponse({
        items: [buildProducer()],
        meta: { page: 1, pageSize: 20, totalItems: 21, totalPages: 2 }
      });
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers' });

    expect(await screen.findByText('Maria Souza')).toBeInTheDocument();
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Próxima' }));

    expect(await screen.findByText('Página Dois')).toBeInTheDocument();
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some((call) =>
        requestUrl(call[0] as RequestInfo).includes('page=2')
      )
    ).toBe(true);
  });

  it('filters producers by name and shows farm/crop previews', async () => {
    const fetchMock = mockProducersAndDashboard(
      (url) => {
        if (url.includes('name=Maria')) {
          return jsonResponse({
            items: [buildProducer({ name: 'Maria Souza', farms: ['Fazenda A'] })],
            meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 }
          });
        }

        return jsonResponse({
          items: [
            buildProducer({
              farms: ['Fazenda A', 'Fazenda B', 'Fazenda C', 'Fazenda D'],
              crops: ['Soja', 'Milho', 'Café', 'Algodão']
            })
          ],
          meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 }
        });
      },
      buildDashboard({
        crops: [
          { crop: 'Algodão', occurrences: 1 },
          { crop: 'Café', occurrences: 1 },
          { crop: 'Milho', occurrences: 1 },
          { crop: 'Soja', occurrences: 2 }
        ]
      })
    );

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers' });

    expect(await screen.findByText('Maria Souza')).toBeInTheDocument();
    expect(
      screen.getByText('Fazenda A, Fazenda B, Fazenda C…')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('mais culturas')).toBeInTheDocument();

    const cropSelect = await screen.findByLabelText('Cultura');
    expect(cropSelect).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Soja' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Milho' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Café' })).toBeInTheDocument();
    expect(screen.getAllByText('Soja').length).toBeGreaterThan(1);
    expect(screen.getAllByText('Milho').length).toBeGreaterThan(1);
    expect(screen.getAllByText('Café').length).toBeGreaterThan(1);

    await user.type(screen.getByPlaceholderText('Buscar por nome'), 'Maria');
    await user.click(screen.getByRole('button', { name: 'Filtrar' }));

    expect(
      fetchMock.mock.calls.some((call) =>
        requestUrl(call[0] as RequestInfo).includes('name=Maria')
      )
    ).toBe(true);
  });

  it('filters producers by crop from select options loaded via dashboard', async () => {
    const fetchMock = mockProducersAndDashboard(
      (url) => {
        if (url.includes('crop=Soja')) {
          return jsonResponse({
            items: [buildProducer({ name: 'Produtor Soja', crops: ['Soja'] })],
            meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 }
          });
        }
        return jsonResponse({
          items: [buildProducer()],
          meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 }
        });
      },
      buildDashboard({
        crops: [
          { crop: 'Café', occurrences: 1 },
          { crop: 'Soja', occurrences: 3 }
        ]
      })
    );

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers' });

    expect(await screen.findByText('Maria Souza')).toBeInTheDocument();

    const cropSelect = await screen.findByLabelText('Cultura');
    await user.selectOptions(cropSelect, 'Soja');
    await user.click(screen.getByRole('button', { name: 'Filtrar' }));

    expect(await screen.findByText('Produtor Soja')).toBeInTheDocument();
    expect(
      fetchMock.mock.calls.some((call) =>
        requestUrl(call[0] as RequestInfo).includes('crop=Soja')
      )
    ).toBe(true);
    expect(
      fetchMock.mock.calls.some((call) =>
        requestUrl(call[0] as RequestInfo).includes('/dashboard')
      )
    ).toBe(true);
  });
});

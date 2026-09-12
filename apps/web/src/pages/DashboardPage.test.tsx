import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import type { DashboardResponse } from '../services/types';
import { jsonResponse } from '../test/api-mocks';
import { renderWithProviders } from '../test/render';
import { requestUrl } from '../test/request-url';

function buildDashboard(
  overrides: Partial<DashboardResponse> = {}
): DashboardResponse {
  return {
    totals: { farms: 0, hectares: '0' },
    farmsByState: [],
    crops: [],
    landUse: { agriculturalArea: '0', vegetationArea: '0' },
    ...overrides
  };
}

function mockDashboardOnce(body: DashboardResponse) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(() => jsonResponse(body));
}

describe('DashboardPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows loading then empty dashboard without fake slices', async () => {
    let resolveDashboard: ((value: Response) => void) | undefined;
    const pending = new Promise<Response>((resolve) => {
      resolveDashboard = resolve;
    });

    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => pending);

    renderWithProviders(<AppRoutes />, { route: '/' });

    expect(screen.getByText('Carregando dashboard…')).toBeInTheDocument();

    resolveDashboard?.(await jsonResponse(buildDashboard()));

    expect(
      await screen.findByText('Total de fazendas')
    ).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('0 ha')).toBeInTheDocument();
    expect(screen.getAllByText('Sem dados')).toHaveLength(3);
    expect(screen.queryByTestId('chart-responsive')).not.toBeInTheDocument();

    const dashboardCalls = fetchMock.mock.calls.filter((call) =>
      requestUrl(call[0]).includes('/dashboard')
    );
    expect(dashboardCalls).toHaveLength(1);
  });

  it('renders populated metrics and textual distribution values', async () => {
    const fetchMock = mockDashboardOnce(
      buildDashboard({
        totals: { farms: 3, hectares: '1500.75' },
        farmsByState: [
          { state: 'MG', farms: 1 },
          { state: 'SP', farms: 2 }
        ],
        crops: [
          { crop: 'Café', occurrences: 1 },
          { crop: 'Milho', occurrences: 1 },
          { crop: 'Soja', occurrences: 2 }
        ],
        landUse: {
          agriculturalArea: '97.25',
          vegetationArea: '63.75'
        }
      })
    );

    renderWithProviders(<AppRoutes />, { route: '/' });

    expect(await screen.findByText('3')).toBeInTheDocument();
    expect(screen.getByText('1.500,75 ha')).toBeInTheDocument();

    const byState = screen.getByRole('region', {
      name: 'Distribuição por estado'
    });
    expect(within(byState).getByText('MG')).toBeInTheDocument();
    expect(within(byState).getByText('1')).toBeInTheDocument();
    expect(within(byState).getByText('SP')).toBeInTheDocument();
    expect(within(byState).getByText('2')).toBeInTheDocument();

    const byCrop = screen.getByRole('region', {
      name: 'Distribuição por cultura'
    });
    expect(within(byCrop).getByText('Soja')).toBeInTheDocument();
    expect(within(byCrop).getByText('2')).toBeInTheDocument();
    expect(within(byCrop).getByText('Milho')).toBeInTheDocument();
    expect(within(byCrop).getByText('Café')).toBeInTheDocument();

    const landUse = screen.getByRole('region', { name: 'Uso do solo' });
    expect(within(landUse).getByText('Área agricultável')).toBeInTheDocument();
    expect(within(landUse).getByText('97,25 ha')).toBeInTheDocument();
    expect(within(landUse).getByText('Área de vegetação')).toBeInTheDocument();
    expect(within(landUse).getByText('63,75 ha')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(
      within(byState).getByRole('button', { name: 'Mostrar porcentagens' })
    );
    expect(within(byState).getByText('33,3%')).toBeInTheDocument();
    expect(within(byState).getByText('66,7%')).toBeInTheDocument();

    await user.click(
      within(byState).getByRole('button', { name: 'Mostrar valores absolutos' })
    );
    expect(within(byState).getByText('1')).toBeInTheDocument();
    expect(within(byState).getByText('2')).toBeInTheDocument();

    expect(screen.queryByText('Sem dados')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('chart-responsive').length).toBeGreaterThan(0);

    const dashboardCalls = fetchMock.mock.calls.filter((call) =>
      requestUrl(call[0]).includes('/dashboard')
    );
    expect(dashboardCalls).toHaveLength(1);
    expect(
      fetchMock.mock.calls.every((call) => {
        const url = requestUrl(call[0]);
        return (
          url.includes('/dashboard') &&
          !url.includes('/producers') &&
          !url.includes('/farms') &&
          !url.includes('/harvests') &&
          !url.includes('/crops')
        );
      })
    ).toBe(true);
  });

  it('shows error state with retry that refetches dashboard', async () => {
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementationOnce(() => Promise.reject(new Error('network')))
      .mockImplementationOnce(() =>
        jsonResponse(
          buildDashboard({
            totals: { farms: 1, hectares: '10.5' }
          })
        )
      );

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/' });

    expect(
      await screen.findByRole('heading', { name: 'Falha ao carregar' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('1')).toBeInTheDocument();
    expect(screen.getByText('10,5 ha')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

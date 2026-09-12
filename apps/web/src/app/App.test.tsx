import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from './router';
import { jsonResponse } from '../test/api-mocks';
import { renderWithProviders } from '../test/render';

function emptyDashboardResponse(): Promise<Response> {
  return jsonResponse({
    totals: { farms: 0, hectares: '0' },
    farmsByState: [],
    crops: [],
    landUse: { agriculturalArea: '0', vegetationArea: '0' }
  });
}

describe('App shell', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders layout landmarks and dashboard route', async () => {
    jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() => emptyDashboardResponse());

    renderWithProviders(<AppRoutes />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Principal' })
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Dashboard' })
    ).toBeInTheDocument();
    expect(await screen.findByText('Total de fazendas')).toBeInTheDocument();
  });

  it('navigates between top-level routes', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (url.includes('/producers')) {
        return jsonResponse({
          items: [],
          meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 }
        });
      }

      return emptyDashboardResponse();
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);

    await user.click(screen.getByRole('link', { name: 'Produtores' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Produtores' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Dashboard' }));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Dashboard' })
    ).toBeInTheDocument();
  });

  it('renders not found placeholder for unknown routes', () => {
    renderWithProviders(<AppRoutes />, { route: '/rota-inexistente' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Página não encontrada' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Voltar ao dashboard' })
    ).toBeInTheDocument();
  });
});

import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import { buildProducer, jsonResponse } from '../test/api-mocks';
import { renderWithProviders } from '../test/render';
import { requestUrl } from '../test/request-url';

describe('ProducerListPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows loading then populated producers', async () => {
    let resolveList: ((value: Response) => void) | undefined;
    const listPromise = new Promise<Response>((resolve) => {
      resolveList = resolve;
    });

    jest.spyOn(globalThis, 'fetch').mockImplementation(() => listPromise);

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
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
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
    const fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementationOnce(() => Promise.reject(new Error('network')))
      .mockImplementationOnce(() =>
        jsonResponse({
          items: [buildProducer({ name: 'Após retry' })],
          meta: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 }
        })
      );

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers' });

    expect(
      await screen.findByRole('heading', { name: 'Falha ao carregar' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByText('Após retry')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('paginates with previous and next controls', async () => {
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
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
});

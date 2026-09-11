import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import {
  apiErrorResponse,
  buildProducer,
  emptyResponse,
  jsonResponse
} from '../test/api-mocks';
import { renderWithProviders } from '../test/render';
import { requestUrl, requestMethod } from '../test/request-url';

describe('ProducerDetailPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows producer details and farms placeholder without farm CTAs', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation(() => jsonResponse(producer));

    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}`
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Maria Souza' })
    ).toBeInTheDocument();
    expect(screen.getByText('CPF 390.533.447-05')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Fazendas' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Gestão de fazendas em breve' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /adicionar fazenda/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /adicionar fazenda/i })).not.toBeInTheDocument();
  });

  it('cancels delete without calling mutation', async () => {
    const producer = buildProducer();
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const method = requestMethod(input, init);
      if (method === 'DELETE') {
        return Promise.reject(new Error('delete should not be called'));
      }
      return jsonResponse(producer);
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}`
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Maria Souza' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(
      fetchMock.mock.calls.some(
        (call) => requestMethod(call[0] as RequestInfo, call[1]) === 'DELETE'
      )
    ).toBe(false);
  });

  it('confirms delete, navigates to list with success feedback', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      if (method === 'DELETE' && url.includes(`/producers/${producer.id}`)) {
        return emptyResponse(204);
      }

      if (method === 'GET' && url.includes('/producers?')) {
        return jsonResponse({
          items: [],
          meta: { page: 1, pageSize: 20, totalItems: 0, totalPages: 0 }
        });
      }

      if (method === 'GET' && url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }

      return Promise.reject(new Error(`Unexpected ${method} ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}`
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Maria Souza' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir' })
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Produtores' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Produtor excluído com sucesso.')
    ).toBeInTheDocument();
  });

  it('keeps dialog open and surfaces delete API failure', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const method = requestMethod(input, init);
      if (method === 'DELETE') {
        return apiErrorResponse(409, 'PRODUCER_HAS_DEPENDENCIES', 'Cannot delete');
      }
      return jsonResponse(producer);
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}`
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Maria Souza' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir' })
    );

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Erro: Cannot delete/i)).toBeInTheDocument();
  });
});

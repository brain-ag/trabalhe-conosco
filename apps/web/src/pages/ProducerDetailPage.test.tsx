import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import {
  apiErrorResponse,
  buildFarm,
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

  it('shows producer details and empty farms state with add CTA', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
      if (url.includes(`/producers/${producer.id}/farms`)) {
        return jsonResponse([]);
      }
      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }
      return Promise.reject(new Error(`Unexpected ${url}`));
    });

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
      await screen.findByRole('heading', { name: 'Nenhuma fazenda cadastrada' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /adicionar fazenda/i })
    ).toHaveAttribute('href', `/producers/${producer.id}/farms/new`);
  });

  it('shows populated farms cards', async () => {
    const producer = buildProducer();
    const farm = buildFarm({ crops: ['Soja', 'Milho'] });
    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
      if (url.includes(`/producers/${producer.id}/farms`)) {
        return jsonResponse([farm]);
      }
      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }
      return Promise.reject(new Error(`Unexpected ${url}`));
    });

    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}`
    });

    expect(
      await screen.findByRole('heading', { name: 'Fazenda Boa Vista' })
    ).toBeInTheDocument();
    expect(screen.getByText('Ribeirão Preto / SP')).toBeInTheDocument();
    expect(screen.getByText('Área total: 100.50 ha')).toBeInTheDocument();
    expect(screen.getByLabelText('Culturas')).toBeInTheDocument();
    expect(screen.getByText('Soja')).toBeInTheDocument();
    expect(screen.getByText('Milho')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir' })).toHaveAttribute(
      'href',
      `/farms/${farm.id}`
    );
  });

  it('shows farms loading then error with retry', async () => {
    const producer = buildProducer();
    let farmsFailed = true;
    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
      if (url.includes(`/producers/${producer.id}/farms`)) {
        if (farmsFailed) {
          return apiErrorResponse(500, 'INTERNAL_ERROR', 'boom');
        }
        return jsonResponse([]);
      }
      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }
      return Promise.reject(new Error(`Unexpected ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}`
    });

    expect(
      await screen.findByText('Não foi possível carregar as fazendas deste produtor.')
    ).toBeInTheDocument();

    farmsFailed = false;
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(
      await screen.findByRole('heading', { name: 'Nenhuma fazenda cadastrada' })
    ).toBeInTheDocument();
  });

  it('cancels delete without calling mutation', async () => {
    const producer = buildProducer();
    const fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);
      if (method === 'DELETE') {
        return Promise.reject(new Error('delete should not be called'));
      }
      if (url.includes('/farms')) {
        return jsonResponse([]);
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

  it('confirms delete, navigates to dashboard with success feedback', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      if (method === 'DELETE' && url.includes(`/producers/${producer.id}`)) {
        return emptyResponse(204);
      }

      if (method === 'GET' && url.includes('/dashboard')) {
        return jsonResponse({
          totals: { farms: 0, hectares: '0' },
          farmsByState: [],
          crops: [],
          landUse: { agriculturalArea: '0', vegetationArea: '0' }
        });
      }

      if (url.includes(`/producers/${producer.id}/farms`)) {
        return jsonResponse([]);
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
      await screen.findByRole('heading', { level: 1, name: 'Dashboard' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Produtor excluído com sucesso.')
    ).toBeInTheDocument();
  });

  it('keeps dialog open and surfaces delete API failure', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const method = requestMethod(input, init);
      const url = requestUrl(input);
      if (method === 'DELETE') {
        return apiErrorResponse(409, 'PRODUCER_HAS_DEPENDENCIES', 'Cannot delete');
      }
      if (url.includes('/farms')) {
        return jsonResponse([]);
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

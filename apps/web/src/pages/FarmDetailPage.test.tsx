import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import {
  buildFarm,
  buildProducer,
  emptyResponse,
  jsonResponse
} from '../test/api-mocks';
import { renderWithProviders } from '../test/render';
import { requestUrl, requestMethod } from '../test/request-url';

describe('FarmDetailPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('shows farm detail with harvest stub and no harvest CTA', async () => {
    const producer = buildProducer();
    const farm = buildFarm();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
      if (url.includes(`/farms/${farm.id}`)) {
        return jsonResponse(farm);
      }
      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }
      return Promise.reject(new Error(`Unexpected ${url}`));
    });

    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fazenda Boa Vista' })
    ).toBeInTheDocument();
    expect(screen.getByText('100.50')).toBeInTheDocument();
    expect(screen.getByText('60.25')).toBeInTheDocument();
    expect(screen.getByText('40.25')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Gestão de safras em breve' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /adicionar safra/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /adicionar safra/i })).not.toBeInTheDocument();
  });

  it('deletes farm and navigates to producer detail', async () => {
    const producer = buildProducer();
    const farm = buildFarm();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      if (method === 'DELETE' && url.includes(`/farms/${farm.id}`)) {
        return emptyResponse(204);
      }

      if (url.includes(`/producers/${producer.id}/farms`)) {
        return jsonResponse([]);
      }

      if (url.includes(`/farms/${farm.id}`)) {
        return jsonResponse(farm);
      }

      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }

      return Promise.reject(new Error(`Unexpected ${method} ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fazenda Boa Vista' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/safras e associações/i)).toBeInTheDocument();

    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Excluir' })
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Maria Souza' })
    ).toBeInTheDocument();
    expect(screen.getByText('Fazenda excluída com sucesso.')).toBeInTheDocument();
  });
});

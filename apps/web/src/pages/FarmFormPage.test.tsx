import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import { clearMunicipalityCache } from '../features/farms/ibge-cities';
import {
  AREA_ALLOCATION_API_MESSAGE
} from '../services/error-mapper';
import {
  apiErrorResponse,
  buildFarm,
  buildProducer,
  jsonResponse
} from '../test/api-mocks';
import { renderWithProviders } from '../test/render';
import { requestUrl, requestMethod } from '../test/request-url';

function ibgeMunicipalitiesResponse(names: string[] = ['Uberaba', 'Ribeirão Preto']) {
  return jsonResponse(names.map((nome, index) => ({ id: index + 1, nome })));
}

function isIbgeMunicipalitiesUrl(url: string): boolean {
  return url.includes('servicodados.ibge.gov.br') && url.includes('/municipios');
}

describe('FarmFormPage', () => {
  afterEach(() => {
    clearMunicipalityCache();
    jest.restoreAllMocks();
  });

  it('blocks submit when client area allocation is exceeded', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
      if (isIbgeMunicipalitiesUrl(url)) {
        return ibgeMunicipalitiesResponse();
      }
      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }
      return Promise.reject(new Error(`Unexpected ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}/farms/new`
    });

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Nova fazenda' })
      ).toBeInTheDocument();
    });

    await user.type(await screen.findByLabelText(/nome/i), 'Nova Fazenda');
    await user.selectOptions(screen.getByLabelText(/estado/i), 'MG');
    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: /cidade/i })).not.toBeDisabled();
    });
    await user.type(screen.getByRole('combobox', { name: /cidade/i }), 'Uberaba');
    await user.keyboard('{Escape}');
    await user.type(screen.getByLabelText(/área total/i), '10');
    await user.type(screen.getByLabelText(/área agricultável/i), '6');
    const vegetationInput = screen.getByLabelText(/área de vegetação/i);
    await user.tab();
    await waitFor(() => {
      expect(vegetationInput).toHaveValue('4');
    });
    await user.clear(vegetationInput);
    await user.type(vegetationInput, '5');

    expect(
      await screen.findAllByText('As áreas excedem a área total em 1 ha.')
    ).not.toHaveLength(0);
    expect(
      screen.getByRole('heading', { name: 'Alocação de áreas inválida' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeDisabled();
  });

  it('creates a farm and navigates to farm detail', async () => {
    const producer = buildProducer();
    const created = buildFarm({ name: 'Nova Fazenda', city: 'Uberaba', state: 'MG' });

    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      if (isIbgeMunicipalitiesUrl(url)) {
        return ibgeMunicipalitiesResponse(['Uberaba', 'Uberlândia']);
      }

      if (method === 'POST' && url.includes(`/producers/${producer.id}/farms`)) {
        return jsonResponse(created, 201);
      }

      if (method === 'GET' && url.includes(`/farms/${created.id}/harvests`)) {
        return jsonResponse([]);
      }

      if (method === 'GET' && url.includes(`/farms/${created.id}`)) {
        return jsonResponse(created);
      }

      if (method === 'GET' && url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }

      return Promise.reject(new Error(`Unexpected ${method} ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}/farms/new`
    });

    expect(await screen.findByRole('heading', { name: 'Nova fazenda' })).toBeInTheDocument();

    await user.type(await screen.findByLabelText(/nome/i), 'Nova Fazenda');
    await user.selectOptions(screen.getByLabelText(/estado/i), 'MG');
    const cityInput = screen.getByRole('combobox', { name: /cidade/i });
    await waitFor(() => {
      expect(cityInput).not.toBeDisabled();
    });
    await user.type(cityInput, 'Uber');
    await user.click(await screen.findByRole('option', { name: 'Uberaba' }));
    await user.type(screen.getByLabelText(/área total/i), '100.50');
    await user.type(screen.getByLabelText(/área agricultável/i), '60.25');
    // Terceiro campo é preenchido pelo autocomplete no blur (100.50 - 60.25).
    await user.tab();
    const vegetationInput = await screen.findByLabelText(/área de vegetação/i);
    await waitFor(() => {
      expect(vegetationInput).toHaveValue('40.25');
    });
    expect(screen.queryByText('Calculando…')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nova Fazenda' })
    ).toBeInTheDocument();
    expect(screen.getByText('Fazenda criada com sucesso.')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Nenhuma safra cadastrada' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '+ Nova safra' })
    ).toBeInTheDocument();
  });

  it('maps INVALID_FARM_AREAS allocation from API', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      if (isIbgeMunicipalitiesUrl(url)) {
        return ibgeMunicipalitiesResponse();
      }

      if (method === 'POST') {
        return apiErrorResponse(
          400,
          'INVALID_FARM_AREAS',
          'Agricultural area plus vegetation area must not exceed total area',
          {
            fields: [
              {
                field: 'areas',
                code: 'AREA_ALLOCATION',
                message: 'agriculturalArea + vegetationArea must be less than or equal to totalArea'
              }
            ]
          }
        );
      }

      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }

      return Promise.reject(new Error(`Unexpected ${method} ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}/farms/new`
    });

    expect(await screen.findByRole('heading', { name: 'Nova fazenda' })).toBeInTheDocument();

    await user.type(await screen.findByLabelText(/nome/i), 'Nova Fazenda');
    await user.selectOptions(screen.getByLabelText(/estado/i), 'MG');
    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: /cidade/i })).not.toBeDisabled();
    });
    await user.type(screen.getByRole('combobox', { name: /cidade/i }), 'Uberaba');
    await user.keyboard('{Escape}');
    await user.type(screen.getByLabelText(/área total/i), '100');
    await user.type(screen.getByLabelText(/área agricultável/i), '40');
    const vegetationInput = screen.getByLabelText(/área de vegetação/i);
    await user.tab();
    await waitFor(() => {
      expect(vegetationInput).toHaveValue('60');
    });
    await user.clear(vegetationInput);
    await user.type(vegetationInput, '40');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findAllByText(AREA_ALLOCATION_API_MESSAGE)).not.toHaveLength(0);
  });

  it('loads edit form and submits update to farm detail', async () => {
    const producer = buildProducer();
    const existing = buildFarm({ name: 'Fazenda Antiga' });
    const updated = buildFarm({ name: 'Fazenda Nova' });
    let current = existing;

    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      if (isIbgeMunicipalitiesUrl(url)) {
        return ibgeMunicipalitiesResponse(['Ribeirão Preto', 'Campinas']);
      }

      if (method === 'PATCH' && url.includes(`/farms/${existing.id}`)) {
        current = updated;
        return jsonResponse(updated);
      }

      if (method === 'GET' && url.includes(`/farms/${existing.id}/harvests`)) {
        return jsonResponse([]);
      }

      if (method === 'GET' && url.includes(`/farms/${existing.id}`)) {
        return jsonResponse(current);
      }

      if (method === 'GET' && url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }

      return Promise.reject(new Error(`Unexpected ${method} ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/farms/${existing.id}/edit`
    });

    expect(await screen.findByDisplayValue('Fazenda Antiga')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: /cidade/i })).toHaveValue(
        'Ribeirão Preto'
      );
    });
    await user.clear(screen.getByLabelText(/nome/i));
    await user.type(screen.getByLabelText(/nome/i), 'Fazenda Nova');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Fazenda Nova' })
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Fazenda atualizada com sucesso.')).toBeInTheDocument();
  });

  it('does not show area required errors when create form opens', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
      if (isIbgeMunicipalitiesUrl(url)) {
        return ibgeMunicipalitiesResponse();
      }
      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }
      return Promise.reject(new Error(`Unexpected ${url}`));
    });

    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}/farms/new`
    });

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Nova fazenda' })
      ).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/área total/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.queryByText('Informe a área em hectares.')
      ).not.toBeInTheDocument();
    });
  });
});

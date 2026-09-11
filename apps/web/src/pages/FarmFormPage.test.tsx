import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import { AREA_ALLOCATION_MESSAGE } from '../features/farms/schema';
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

describe('FarmFormPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('blocks submit when client area allocation is exceeded', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }
      return Promise.reject(new Error(`Unexpected ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${producer.id}/farms/new`
    });

    expect(await screen.findByRole('heading', { name: 'Nova fazenda' })).toBeInTheDocument();

    await user.type(await screen.findByLabelText(/nome/i), 'Nova Fazenda');
    await user.type(screen.getByLabelText(/cidade/i), 'Uberaba');
    await user.type(screen.getByLabelText(/estado/i), 'MG');
    await user.type(screen.getByLabelText(/área total/i), '10');
    await user.type(screen.getByLabelText(/área agricultável/i), '6');
    await user.type(screen.getByLabelText(/área de vegetação/i), '5');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findAllByText(AREA_ALLOCATION_MESSAGE)).not.toHaveLength(0);
    expect(
      screen.getByRole('heading', { name: 'Alocação de áreas inválida' })
    ).toBeInTheDocument();
  });

  it('creates a farm and navigates to farm detail', async () => {
    const producer = buildProducer();
    const created = buildFarm({ name: 'Nova Fazenda', city: 'Uberaba', state: 'MG' });

    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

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
    await user.type(screen.getByLabelText(/cidade/i), 'Uberaba');
    await user.type(screen.getByLabelText(/estado/i), 'MG');
    await user.type(screen.getByLabelText(/área total/i), '100.50');
    await user.type(screen.getByLabelText(/área agricultável/i), '60.25');
    await user.type(screen.getByLabelText(/área de vegetação/i), '40.25');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nova Fazenda' })
    ).toBeInTheDocument();
    expect(screen.getByText('Fazenda criada com sucesso.')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Nenhuma safra cadastrada' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Adicionar safra' })
    ).toBeInTheDocument();
  });

  it('maps INVALID_FARM_AREAS allocation from API', async () => {
    const producer = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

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
    await user.type(screen.getByLabelText(/cidade/i), 'Uberaba');
    await user.type(screen.getByLabelText(/estado/i), 'MG');
    await user.type(screen.getByLabelText(/área total/i), '100');
    await user.type(screen.getByLabelText(/área agricultável/i), '40');
    await user.type(screen.getByLabelText(/área de vegetação/i), '40');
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
});

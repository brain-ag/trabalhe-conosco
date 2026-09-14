import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import {
  apiErrorResponse,
  buildCrop,
  buildFarm,
  buildHarvest,
  buildProducer,
  emptyResponse,
  jsonResponse
} from '../test/api-mocks';
import { renderWithProviders } from '../test/render';
import { requestUrl, requestMethod } from '../test/request-url';
import type { HarvestResponse } from '../services/types';

describe('FarmDetailPage harvests', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  function mockFarmPage(options?: {
    farm?: ReturnType<typeof buildFarm>;
    harvests?: HarvestResponse[];
    onMutation?: (
      method: string,
      url: string,
      body: unknown
    ) => Promise<Response> | null;
  }) {
    const producer = buildProducer();
    const farm = options?.farm ?? buildFarm();
    let harvests: HarvestResponse[] = options?.harvests ?? [];

    jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      let body: unknown;
      if (typeof init?.body === 'string' && init.body.length > 0) {
        body = JSON.parse(init.body) as unknown;
      } else if (typeof Request !== 'undefined' && input instanceof Request) {
        const requestBody = (input as Request & { body?: BodyInit | null }).body;
        if (typeof requestBody === 'string' && requestBody.length > 0) {
          body = JSON.parse(requestBody) as unknown;
        }
      }

      const custom = options?.onMutation?.(method, url, body);
      if (custom != null) {
        return await custom;
      }

      if (method === 'GET' && url.includes(`/farms/${farm.id}/harvests`)) {
        return jsonResponse(harvests);
      }

      if (method === 'POST' && url.includes(`/farms/${farm.id}/harvests`)) {
        const label =
          typeof body === 'object' &&
          body !== null &&
          'label' in body &&
          typeof body.label === 'string'
            ? body.label
            : 'Safra sem rótulo';
        const created = buildHarvest({
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          farmId: farm.id,
          label,
          crops: []
        });
        harvests = [...harvests, created];
        return jsonResponse(created, 201);
      }

      if (method === 'PATCH' && url.includes('/harvests/')) {
        const harvestId = url.split('/harvests/')[1]?.split(/[/?#]/)[0] ?? '';
        const label =
          typeof body === 'object' &&
          body !== null &&
          'label' in body &&
          typeof body.label === 'string'
            ? body.label
            : '';
        harvests = harvests.map((item) =>
          item.id === harvestId ? { ...item, label } : item
        );
        const updated = harvests.find((item) => item.id === harvestId);
        return jsonResponse(updated ?? buildHarvest({ id: harvestId, label }));
      }

      if (
        method === 'DELETE' &&
        url.includes('/harvests/') &&
        !url.includes('/crops/')
      ) {
        const harvestId = url.split('/harvests/')[1]?.split(/[/?#]/)[0] ?? '';
        harvests = harvests.filter((item) => item.id !== harvestId);
        return emptyResponse(204);
      }

      if (method === 'POST' && url.includes('/harvests/') && url.includes('/crops')) {
        const harvestId = url.split('/harvests/')[1]?.split('/')[0] ?? '';
        const name =
          typeof body === 'object' &&
          body !== null &&
          'name' in body &&
          typeof body.name === 'string'
            ? body.name
            : 'Cultura';
        const crop = buildCrop({
          id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          name
        });
        harvests = harvests.map((item) =>
          item.id === harvestId
            ? { ...item, crops: [...item.crops, crop] }
            : item
        );
        return jsonResponse(crop, 201);
      }

      if (method === 'DELETE' && url.includes('/crops/')) {
        const afterHarvests = url.split('/harvests/')[1] ?? '';
        const [harvestId = '', , cropId = ''] = afterHarvests.split('/');
        harvests = harvests.map((item) =>
          item.id === harvestId
            ? {
                ...item,
                crops: item.crops.filter((crop) => crop.id !== cropId)
              }
            : item
        );
        return emptyResponse(204);
      }

      if (method === 'DELETE' && url.includes(`/farms/${farm.id}`)) {
        return emptyResponse(204);
      }

      if (method === 'GET' && url.includes(`/producers/${producer.id}/farms`)) {
        return jsonResponse([]);
      }

      if (method === 'GET' && url.includes(`/farms/${farm.id}`)) {
        return jsonResponse(farm);
      }

      if (method === 'GET' && url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }

      throw new Error(`Unexpected ${method} ${url}`);
    });

    return { producer, farm };
  }

  async function openHarvestMenu(
    user: ReturnType<typeof userEvent.setup>,
    displayLabel: string
  ) {
    const harvestHeading = await screen.findByRole('heading', {
      name: displayLabel
    });
    const card = harvestHeading.closest('article');
    if (card === null) {
      throw new Error('Expected harvest article');
    }
    const harvestCard = within(card);
    await user.click(
      harvestCard.getByRole('button', { name: `Ações da safra ${displayLabel}` })
    );
    return harvestCard;
  }

  it('shows empty harvest state with create CTA', async () => {
    const { farm } = mockFarmPage({ harvests: [] });
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fazenda Boa Vista' })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Nenhuma safra cadastrada' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '+ Nova safra' })
    ).toBeInTheDocument();
  });

  it('renders area summary with remaining area when unused', async () => {
    const farm = buildFarm({
      totalArea: '100.50',
      agriculturalArea: '40.25',
      vegetationArea: '40.25'
    });
    mockFarmPage({ farm, harvests: [] });
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(await screen.findByRole('heading', { name: 'Áreas' })).toBeInTheDocument();
    expect(screen.getByText('Área total')).toBeInTheDocument();
    expect(screen.getByText('100,5 ha')).toBeInTheDocument();
    expect(screen.getByText('Agricultável')).toBeInTheDocument();
    expect(screen.getAllByText('40,25 ha')).toHaveLength(2);
    expect(screen.getByText('Não classificado')).toBeInTheDocument();
    expect(screen.getByText('20 ha')).toBeInTheDocument();
    expect(screen.getByText(/Uso registrado:/i)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: /uso da área/i })).toBeInTheDocument();
  });

  it('shows harvest list error with retry', async () => {
    const producer = buildProducer();
    const farm = buildFarm();
    let failHarvests = true;

    jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = requestUrl(input);
      if (url.includes(`/farms/${farm.id}/harvests`)) {
        if (failHarvests) {
          return apiErrorResponse(500, 'INTERNAL_ERROR', 'boom');
        }
        return jsonResponse([]);
      }
      if (url.includes(`/farms/${farm.id}`)) {
        return jsonResponse(farm);
      }
      if (url.includes(`/producers/${producer.id}`)) {
        return jsonResponse(producer);
      }
      return Promise.reject(new Error(`Unexpected ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(
      await screen.findByText('Não foi possível carregar as safras desta fazenda.')
    ).toBeInTheDocument();

    failHarvests = false;
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(
      await screen.findByRole('heading', { name: 'Nenhuma safra cadastrada' })
    ).toBeInTheDocument();
  });

  it('creates a harvest via dialog', async () => {
    const { farm } = mockFarmPage({ harvests: [] });
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    await user.click(
      await screen.findByRole('button', { name: '+ Nova safra' })
    );

    const dialog = await screen.findByRole('dialog', { name: 'Adicionar safra' });
    await user.type(
      within(dialog).getByLabelText(/rótulo da safra/i),
      'Safra 2022'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findByRole('heading', { name: '2022' })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Safras (1)' })).toBeInTheDocument();
  });

  it('shows harvest label conflict from API 409', async () => {
    const existing = buildHarvest({ label: 'Safra 2021' });
    const { farm } = mockFarmPage({
      harvests: [existing],
      onMutation: (method, url) => {
        if (method === 'POST' && url.includes(`/farms/${farm.id}/harvests`)) {
          return apiErrorResponse(
            409,
            'HARVEST_ALREADY_EXISTS',
            'Harvest already exists'
          );
        }
        return null;
      }
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    await user.click(
      await screen.findByRole('button', { name: '+ Nova safra' })
    );
    const dialog = await screen.findByRole('dialog', { name: 'Adicionar safra' });
    await user.type(
      within(dialog).getByLabelText(/rótulo da safra/i),
      'Safra 2021'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }));

    expect(
      await within(dialog).findAllByText(
        'Já existe uma safra com este rótulo nesta fazenda.'
      )
    ).toHaveLength(1);
  });

  it('edits and deletes a harvest from the actions menu', async () => {
    const harvest = buildHarvest({
      label: 'Safra 2021',
      crops: [buildCrop({ name: 'Soja' })]
    });
    const { farm } = mockFarmPage({ harvests: [harvest] });
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(await screen.findByRole('heading', { name: '2021' })).toBeInTheDocument();
    expect(screen.getByText('Soja')).toBeInTheDocument();
    expect(screen.getByText('1 cultura')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /remover soja/i })
    ).not.toBeInTheDocument();

    const harvestCard = await openHarvestMenu(user, '2021');
    await user.click(screen.getByRole('menuitem', { name: 'Editar safra' }));

    expect(harvestCard.getByText('Editando')).toBeInTheDocument();
    expect(
      harvestCard.getByRole('button', { name: /remover soja/i })
    ).toBeInTheDocument();

    await user.click(harvestCard.getByRole('button', { name: 'Alterar rótulo' }));
    const editDialog = await screen.findByRole('dialog', { name: 'Editar safra' });
    const labelInput = within(editDialog).getByLabelText(/rótulo da safra/i);
    await user.clear(labelInput);
    await user.type(labelInput, 'Safra 2021/22');
    await user.click(within(editDialog).getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findByRole('heading', { name: '2021/22' })
    ).toBeInTheDocument();

    const updatedHeading = screen.getByRole('heading', { name: '2021/22' });
    const updatedCardEl = updatedHeading.closest('article');
    if (updatedCardEl === null) {
      throw new Error('Expected updated harvest article');
    }
    const updatedCard = within(updatedCardEl);

    await user.click(updatedCard.getByRole('button', { name: 'Concluir' }));
    await user.click(
      updatedCard.getByRole('button', { name: 'Ações da safra 2021/22' })
    );
    await user.click(screen.getByRole('menuitem', { name: 'Excluir safra' }));
    const deleteDialog = screen.getByRole('dialog', { name: 'Excluir safra' });
    await user.click(
      within(deleteDialog).getByRole('button', { name: 'Excluir' })
    );

    await waitFor(() => {
      expect(
        screen.queryByRole('heading', { name: '2021/22' })
      ).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole('heading', { name: 'Nenhuma safra cadastrada' })
    ).toBeInTheDocument();
  });

  it('associates a crop via modal and shows duplicate 409 feedback', async () => {
    const harvest = buildHarvest({
      crops: [buildCrop({ name: 'Soja' })]
    });
    const { farm } = mockFarmPage({
      harvests: [harvest],
      onMutation: (method, url) => {
        if (method === 'POST' && url.includes('/crops')) {
          return apiErrorResponse(
            409,
            'HARVEST_CROP_ALREADY_EXISTS',
            'Crop already associated'
          );
        }
        return null;
      }
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(await screen.findByText('Soja')).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/adicionar cultura/i)
    ).not.toBeInTheDocument();

    await openHarvestMenu(user, '2021');
    await user.click(screen.getByRole('menuitem', { name: 'Adicionar cultura' }));

    const dialog = await screen.findByRole('dialog', { name: 'Adicionar cultura' });
    expect(within(dialog).getByText('2021')).toBeInTheDocument();
    await user.type(within(dialog).getByLabelText(/cultura/i), 'Soja');
    expect(
      within(dialog).getByText(/já está nesta safra/i)
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Adicionar' }));

    expect(
      await within(dialog).findByText(
        'Esta cultura já está associada a esta safra.'
      )
    ).toBeInTheDocument();
    expect(
      within(dialog).queryAllByText(
        'Esta cultura já está associada a esta safra.'
      )
    ).toHaveLength(1);
    expect(
      within(dialog).queryByText('Esta cultura já está nesta safra.')
    ).not.toBeInTheDocument();
  });

  it('associates and removes a crop only while editing', async () => {
    const harvest = buildHarvest({ crops: [] });
    const { farm } = mockFarmPage({ harvests: [harvest] });
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(
      await screen.findByText(/nenhuma cultura associada/i)
    ).toBeInTheDocument();

    const harvestCard = await openHarvestMenu(user, '2021');
    await user.click(screen.getByRole('menuitem', { name: 'Editar safra' }));
    await user.click(
      harvestCard.getByRole('button', { name: '+ Adicionar cultura' })
    );

    const dialog = await screen.findByRole('dialog', { name: 'Adicionar cultura' });
    await user.type(within(dialog).getByLabelText(/cultura/i), 'Milho');
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar' }));

    expect(await screen.findByText('Milho')).toBeInTheDocument();

    await user.click(
      harvestCard.getByRole('button', {
        name: 'Remover Milho de Safra 2021'
      })
    );
    const removeDialog = screen.getByRole('dialog', { name: 'Remover cultura' });
    await user.click(
      within(removeDialog).getByRole('button', { name: 'Remover' })
    );

    await waitFor(() => {
      expect(screen.queryByText('Milho')).not.toBeInTheDocument();
    });
    expect(
      screen.getByText(/nenhuma cultura associada/i)
    ).toBeInTheDocument();
  });

  it('deletes farm and navigates to producer detail', async () => {
    const { farm } = mockFarmPage({ harvests: [] });
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: `/farms/${farm.id}` });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fazenda Boa Vista' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(
      screen.getByRole('dialog', { name: 'Excluir fazenda' })
    ).toBeInTheDocument();
    expect(screen.getByText(/safras e associações/i)).toBeInTheDocument();

    await user.click(
      within(screen.getByRole('dialog', { name: 'Excluir fazenda' })).getByRole(
        'button',
        { name: 'Excluir' }
      )
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Maria Souza' })
    ).toBeInTheDocument();
    expect(screen.getByText('Fazenda excluída com sucesso.')).toBeInTheDocument();
  });
});

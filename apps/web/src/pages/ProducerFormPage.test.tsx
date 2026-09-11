import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from '../app/router';
import {
  apiErrorResponse,
  buildProducer,
  jsonResponse
} from '../test/api-mocks';
import { renderWithProviders } from '../test/render';
import { requestUrl, requestMethod } from '../test/request-url';
import { DOCUMENT_ALREADY_EXISTS_MESSAGE } from '../services/error-mapper';

describe('ProducerFormPage', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('validates required fields on create', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.reject(new Error('fetch should not be called'))
    );

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers/new' });

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Informe o nome do produtor.')).toBeInTheDocument();
    expect(screen.getByText('Informe o CPF ou CNPJ.')).toBeInTheDocument();
  });

  it('rejects document with invalid digit length', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.reject(new Error('fetch should not be called'))
    );

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers/new' });

    await user.type(screen.getByLabelText(/nome/i), 'Maria Souza');
    await user.type(screen.getByLabelText(/cpf ou cnpj/i), '123');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findByText('Informe um CPF (11 dígitos) ou CNPJ (14 dígitos).')
    ).toBeInTheDocument();
  });

  it('creates a producer and navigates to detail with success feedback', async () => {
    const created = buildProducer();
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      if (method === 'POST' && url.endsWith('/producers')) {
        return jsonResponse(created, 201);
      }

      if (url.includes(`/producers/${created.id}/farms`)) {
        return jsonResponse([]);
      }

      if (method === 'GET' && url.endsWith(`/producers/${created.id}`)) {
        return jsonResponse(created);
      }

      return Promise.reject(new Error(`Unexpected request ${method} ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers/new' });

    await user.type(screen.getByLabelText(/nome/i), 'Maria Souza');
    await user.type(screen.getByLabelText(/cpf ou cnpj/i), '390.533.447-05');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Maria Souza' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Produtor criado com sucesso.')
    ).toBeInTheDocument();
  });

  it('maps INVALID_DOCUMENT to the document field', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const method = requestMethod(input, init);
      if (method === 'POST') {
        return apiErrorResponse(400, 'INVALID_DOCUMENT', 'Invalid CPF document');
      }
      return Promise.reject(new Error(`Unexpected ${method} ${requestUrl(input)}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers/new' });

    await user.type(screen.getByLabelText(/nome/i), 'Maria Souza');
    await user.type(screen.getByLabelText(/cpf ou cnpj/i), '39053344705');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByText('Invalid CPF document')).toBeInTheDocument();
  });

  it('shows duplicate document conflict message for 409', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const method = requestMethod(input, init);
      if (method === 'POST') {
        return apiErrorResponse(
          409,
          'DOCUMENT_ALREADY_EXISTS',
          'Document already exists'
        );
      }
      return Promise.reject(new Error(`Unexpected ${method} ${requestUrl(input)}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { route: '/producers/new' });

    await user.type(screen.getByLabelText(/nome/i), 'Maria Souza');
    await user.type(screen.getByLabelText(/cpf ou cnpj/i), '39053344705');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(
      await screen.findAllByText(DOCUMENT_ALREADY_EXISTS_MESSAGE)
    ).not.toHaveLength(0);
  });

  it('loads edit form and submits update', async () => {
    const existing = buildProducer({ name: 'Nome Antigo' });
    const updated = buildProducer({ name: 'Nome Novo' });
    let current = existing;

    jest.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = requestUrl(input);
      const method = requestMethod(input, init);

      if (url.includes(`/producers/${existing.id}/farms`)) {
        return jsonResponse([]);
      }

      if (method === 'GET' && url.includes(`/producers/${existing.id}`)) {
        return jsonResponse(current);
      }

      if (method === 'PATCH' && url.includes(`/producers/${existing.id}`)) {
        current = updated;
        return jsonResponse(updated);
      }

      return Promise.reject(new Error(`Unexpected ${method} ${url}`));
    });

    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, {
      route: `/producers/${existing.id}/edit`
    });

    expect(await screen.findByDisplayValue('Nome Antigo')).toBeInTheDocument();
    expect(screen.getByDisplayValue('390.533.447-05')).toBeInTheDocument();

    await user.clear(screen.getByLabelText(/nome/i));
    await user.type(screen.getByLabelText(/nome/i), 'Nome Novo');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { level: 1, name: 'Nome Novo' })
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText('Produtor atualizado com sucesso.')
    ).toBeInTheDocument();
  });
});

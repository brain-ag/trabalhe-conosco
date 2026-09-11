import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppRoutes } from './router';
import { renderWithProviders } from '../test/render';

describe('App shell', () => {
  it('renders layout landmarks and dashboard placeholder', () => {
    renderWithProviders(<AppRoutes />);

    expect(
      screen.getByRole('banner')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Principal' })
    ).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Painel' })
    ).toBeInTheDocument();
  });

  it('navigates between top-level routes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />);

    await user.click(screen.getByRole('link', { name: 'Produtores' }));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Produtores' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Painel' }));

    expect(
      screen.getByRole('heading', { level: 1, name: 'Painel' })
    ).toBeInTheDocument();
  });

  it('renders not found placeholder for unknown routes', () => {
    renderWithProviders(<AppRoutes />, { route: '/rota-inexistente' });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Página não encontrada' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Voltar ao painel' })
    ).toBeInTheDocument();
  });
});

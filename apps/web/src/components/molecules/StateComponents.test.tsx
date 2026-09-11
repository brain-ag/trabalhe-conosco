import { screen } from '@testing-library/react';
import { EmptyState } from './EmptyState';
import { ErrorMessage } from './ErrorMessage';
import { LoadingState } from './LoadingState';
import { Button } from '../atoms/Button';
import { renderWithProviders } from '../../test/render';

describe('state components', () => {
  it('renders loading state with status semantics', () => {
    renderWithProviders(<LoadingState message="Buscando dados…" />);

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Buscando dados…')).toBeInTheDocument();
  });

  it('renders empty state with optional action', () => {
    renderWithProviders(
      <EmptyState
        title="Nenhum item"
        description="Cadastre o primeiro item."
        action={<Button>Criar</Button>}
      />
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'Nenhum item' })
    ).toBeInTheDocument();
    expect(screen.getByText('Cadastre o primeiro item.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Criar' })).toBeInTheDocument();
  });

  it('renders error message variants', () => {
    const { rerender } = renderWithProviders(
      <ErrorMessage message="Falha inline" variant="inline" />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Falha inline');

    rerender(
      <ErrorMessage
        message="Falha de seção"
        variant="section"
        title="Não foi possível carregar"
      />
    );

    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Não foi possível carregar'
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Falha de seção')).toBeInTheDocument();
  });
});

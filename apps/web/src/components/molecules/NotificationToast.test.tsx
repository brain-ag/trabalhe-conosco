import { screen } from '@testing-library/react';
import { NotificationToast } from './NotificationToast';
import { renderWithProviders } from '../../test/render';

describe('NotificationToast', () => {
  it('renders success toast as status', () => {
    renderWithProviders(
      <NotificationToast variant="success" message="Produtor criado com sucesso." />
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'Produtor criado com sucesso.'
    );
  });

  it('renders error toast with title as alert', () => {
    renderWithProviders(
      <NotificationToast
        variant="error"
        title="Alocação de áreas inválida"
        message="A soma de área agricultável e vegetação não pode ultrapassar a área total."
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Alocação de áreas inválida' })
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'A soma de área agricultável e vegetação não pode ultrapassar a área total.'
    );
  });
});

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ConfirmDialog } from './ConfirmDialog';
import { Button } from '../atoms/Button';
import { renderWithProviders } from '../../test/render';

function DialogHarness() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => {
        setOpen(true);
      }}>
        Abrir diálogo
      </Button>
      <ConfirmDialog
        open={open}
        title="Confirmar ação"
        description="Esta ação pode ser desfeita apenas em histórias futuras."
        onCancel={() => {
          setOpen(false);
        }}
        onConfirm={() => {
          setOpen(false);
        }}
      />
    </>
  );
}

describe('ConfirmDialog', () => {
  it('traps keyboard focus and closes with Escape while restoring focus', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DialogHarness />);

    const trigger = screen.getByRole('button', { name: 'Abrir diálogo' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Confirmar ação' });
    expect(dialog).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Confirmar' })).toHaveFocus();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();

    await user.keyboard('{Escape}');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(trigger).toHaveFocus();
  });

  it('cancels from the cancel action', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DialogHarness />);

    await user.click(screen.getByRole('button', { name: 'Abrir diálogo' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

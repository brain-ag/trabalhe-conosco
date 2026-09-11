import { screen } from '@testing-library/react';
import { FormField } from './FormField';
import { Input } from '../atoms/Input';
import { renderWithProviders } from '../../test/render';

describe('FormField', () => {
  it('associates label, helper, and error with the control', () => {
    renderWithProviders(
      <FormField
        label="Nome"
        required
        helperText="Nome completo"
        errorMessage="Informe o nome"
      >
        <Input />
      </FormField>
    );

    const input = screen.getByLabelText(/Nome/);
    expect(input).toHaveAttribute('aria-required', 'true');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/Nome completo/);
    expect(screen.getByRole('alert')).toHaveTextContent('Informe o nome');
  });
});

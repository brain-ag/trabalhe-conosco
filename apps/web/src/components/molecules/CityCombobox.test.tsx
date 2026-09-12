import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { CityCombobox } from '../../components/molecules/CityCombobox';
import { clearMunicipalityCache } from '../../features/farms/ibge-cities';
import { jsonResponse } from '../../test/api-mocks';
import { renderWithProviders } from '../../test/render';

function ControlledCityCombobox({ stateCode }: { stateCode: string }) {
  const [value, setValue] = useState('');
  return (
    <label>
      Cidade
      <CityCombobox
        value={value}
        onChange={setValue}
        stateCode={stateCode}
      />
    </label>
  );
}

describe('CityCombobox', () => {
  afterEach(() => {
    clearMunicipalityCache();
    jest.restoreAllMocks();
  });

  it('loads municipalities, filters and selects an option', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      jsonResponse([
        { id: 1, nome: 'Uberaba' },
        { id: 2, nome: 'Uberlândia' },
        { id: 3, nome: 'Belo Horizonte' }
      ])
    );

    const user = userEvent.setup();
    renderWithProviders(<ControlledCityCombobox stateCode="MG" />);

    expect(await screen.findByText('Carregando cidades…')).toBeInTheDocument();

    const input = screen.getByRole('combobox', { name: /cidade/i });
    await waitFor(() => {
      expect(screen.queryByText('Carregando cidades…')).not.toBeInTheDocument();
    });

    await user.type(input, 'Uber');
    expect(await screen.findByRole('option', { name: 'Uberaba' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Uberlândia' })).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: 'Belo Horizonte' })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Uberaba' }));
    expect(input).toHaveValue('Uberaba');
  });

  it('stays disabled until a state is selected', () => {
    renderWithProviders(<ControlledCityCombobox stateCode="" />);
    expect(screen.getByRole('combobox', { name: /cidade/i })).toBeDisabled();
  });
});

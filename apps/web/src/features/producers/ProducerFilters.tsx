import { css, useTheme } from '@emotion/react';
import { useEffect, useState } from 'react';
import {
  ClearFiltersIcon,
  FilterIcon,
  IconButton
} from '../../components/atoms/IconButton';
import { Input } from '../../components/atoms/Input';
import { Select } from '../../components/atoms/Select';
import { FormField } from '../../components/molecules/FormField';
import { FREE_TEXT_MAX_LENGTH } from './schema';

export interface ProducerFiltersValues {
  name: string;
  document: string;
  farm: string;
  crop: string;
}

export interface ProducerFiltersProps {
  values: ProducerFiltersValues;
  cropOptions: string[];
  cropsLoading?: boolean;
  onApply: (values: ProducerFiltersValues) => void;
  onClear: () => void;
}

const EMPTY_FILTERS: ProducerFiltersValues = {
  name: '',
  document: '',
  farm: '',
  crop: ''
};

export function emptyProducerFilters(): ProducerFiltersValues {
  return { ...EMPTY_FILTERS };
}

function isBlank(filters: ProducerFiltersValues): boolean {
  return (
    filters.name.trim() === '' &&
    filters.document.trim() === '' &&
    filters.farm.trim() === '' &&
    filters.crop.trim() === ''
  );
}

export function ProducerFilters({
  values,
  cropOptions,
  cropsLoading = false,
  onApply,
  onClear
}: ProducerFiltersProps) {
  const theme = useTheme();
  const [draft, setDraft] = useState<ProducerFiltersValues>(values);

  useEffect(() => {
    setDraft(values);
  }, [values]);

  const updateField = (field: keyof ProducerFiltersValues, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = (event: { preventDefault: () => void }) => {
    event.preventDefault();
    onApply({
      name: draft.name.trim(),
      document: draft.document.trim(),
      farm: draft.farm.trim(),
      crop: draft.crop.trim()
    });
  };

  const handleClear = () => {
    setDraft(emptyProducerFilters());
    onClear();
  };

  const selectOptions =
    draft.crop !== '' && !cropOptions.includes(draft.crop)
      ? [...cropOptions, draft.crop]
      : cropOptions;

  return (
    <form
      aria-label="Filtros de produtores"
      onSubmit={handleSubmit}
      css={css({
        padding: theme.space[4],
      })}
    >
      <div
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: theme.space[3]
        })}
      >
        <div css={fieldSlotCss}>
          <FormField label="Nome">
            <Input
              value={draft.name}
              onChange={(event) => {
                updateField('name', event.target.value);
              }}
              placeholder="Buscar por nome"
              autoComplete="off"
              maxLength={FREE_TEXT_MAX_LENGTH}
            />
          </FormField>
        </div>
        <div css={fieldSlotCss}>
          <FormField label="Documento">
            <Input
              value={draft.document}
              onChange={(event) => {
                updateField('document', event.target.value);
              }}
              placeholder="CPF ou CNPJ"
              inputMode="numeric"
              autoComplete="off"
              maxLength={18}
            />
          </FormField>
        </div>
        <div css={fieldSlotCss}>
          <FormField label="Fazenda">
            <Input
              value={draft.farm}
              onChange={(event) => {
                updateField('farm', event.target.value);
              }}
              placeholder="Buscar por fazenda"
              autoComplete="off"
              maxLength={FREE_TEXT_MAX_LENGTH}
            />
          </FormField>
        </div>
        <div css={fieldSlotCss}>
          <FormField label="Cultura">
            <Select
              value={draft.crop}
              disabled={cropsLoading}
              aria-busy={cropsLoading || undefined}
              onChange={(event) => {
                updateField('crop', event.target.value);
              }}
            >
              <option value="">
                {cropsLoading ? 'Carregando culturas…' : 'Todas as culturas'}
              </option>
              {selectOptions.map((crop) => (
                <option key={crop} value={crop}>
                  {crop}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
        <div
          css={css({
            display: 'flex',
            flexShrink: 0,
            gap: theme.space[2],
            marginLeft: 'auto'
          })}
        >
          <IconButton
            type="button"
            variant="secondary"
            aria-label="Limpar"
            onClick={handleClear}
            disabled={isBlank(draft) && isBlank(values)}
          >
            <ClearFiltersIcon />
          </IconButton>
          <IconButton type="submit" variant="primary" aria-label="Filtrar">
            <FilterIcon />
          </IconButton>
        </div>
      </div>
    </form>
  );
}

const fieldSlotCss = css({
  flex: '1 1 8.5rem',
  minWidth: 0,
  maxWidth: '100%'
});

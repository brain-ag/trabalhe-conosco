import { css, useTheme } from '@emotion/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/atoms/Button';
import { Input } from '../../components/atoms/Input';
import { ErrorMessage } from '../../components/molecules/ErrorMessage';
import { FormField } from '../../components/molecules/FormField';
import { mapFarmApiError } from '../../services/error-mapper';
import type { FarmResponse } from '../../services/types';
import { useCreateFarmMutation, useUpdateFarmMutation } from './api';
import {
  AREA_ALLOCATION_MESSAGE,
  farmFormSchema,
  type FarmFormValues
} from './schema';

export interface FarmFormProps {
  mode: 'create' | 'edit';
  producerId: string;
  farmId?: string;
  initialValues?: FarmFormValues;
  onCancel: () => void;
  onSuccess: (farm: FarmResponse) => void;
}

const emptyValues: FarmFormValues = {
  name: '',
  city: '',
  state: '',
  totalArea: '',
  agriculturalArea: '',
  vegetationArea: ''
};

const AREA_FIELDS = [
  'totalArea',
  'agriculturalArea',
  'vegetationArea'
] as const;

export function FarmForm({
  mode,
  producerId,
  farmId,
  initialValues,
  onCancel,
  onSuccess
}: FarmFormProps) {
  const theme = useTheme();
  const [formError, setFormError] = useState<string | null>(null);
  const [createFarm, createState] = useCreateFarmMutation();
  const [updateFarm, updateState] = useUpdateFarmMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors }
  } = useForm<FarmFormValues>({
    resolver: zodResolver(farmFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: initialValues ?? emptyValues
  });

  useEffect(() => {
    if (initialValues !== undefined) {
      reset(initialValues);
    }
  }, [initialValues, reset]);

  const allocationClientError =
    errors.totalArea?.message === AREA_ALLOCATION_MESSAGE ||
    errors.agriculturalArea?.message === AREA_ALLOCATION_MESSAGE ||
    errors.vegetationArea?.message === AREA_ALLOCATION_MESSAGE;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);

    const body = {
      name: values.name.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      totalArea: values.totalArea.trim(),
      agriculturalArea: values.agriculturalArea.trim(),
      vegetationArea: values.vegetationArea.trim()
    };

    try {
      let farm: FarmResponse;
      if (mode === 'create') {
        farm = await createFarm({ producerId, body }).unwrap();
      } else {
        if (farmId === undefined) {
          setFormError('Identificador da fazenda ausente.');
          return;
        }

        farm = await updateFarm({
          farmId,
          producerId,
          body
        }).unwrap();
      }

      onSuccess(farm);
    } catch (error) {
      const mapped = mapFarmApiError(error);
      let assignedField = false;

      if (mapped.fieldErrors.areas !== undefined) {
        for (const field of AREA_FIELDS) {
          setError(field, {
            type: 'server',
            message: mapped.fieldErrors.areas
          });
        }
        setFormError(mapped.fieldErrors.areas);
        assignedField = true;
      }

      for (const [field, message] of Object.entries(mapped.fieldErrors)) {
        if (field === 'areas') {
          continue;
        }

        if (
          field === 'name' ||
          field === 'city' ||
          field === 'state' ||
          field === 'totalArea' ||
          field === 'agriculturalArea' ||
          field === 'vegetationArea'
        ) {
          setError(field, { type: 'server', message });
          assignedField = true;
        }
      }

      if (!assignedField || Object.keys(mapped.fieldErrors).length === 0) {
        setFormError(mapped.message);
      } else if (mapped.fieldErrors.areas === undefined) {
        setFormError(mapped.message);
      }
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void onSubmit(event);
      }}
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[4],
        maxWidth: '36rem'
      })}
    >
      <FormField label="Nome" required errorMessage={errors.name?.message}>
        <Input autoComplete="organization" {...register('name')} />
      </FormField>

      <FormField label="Cidade" required errorMessage={errors.city?.message}>
        <Input autoComplete="address-level2" {...register('city')} />
      </FormField>

      <FormField
        label="Estado"
        required
        helperText="Texto livre. O backend normaliza para maiúsculas."
        errorMessage={errors.state?.message}
      >
        <Input autoComplete="address-level1" {...register('state')} />
      </FormField>

      <FormField
        label="Área total (ha)"
        required
        helperText="Use ponto decimal (ex.: 1250.50)."
        errorMessage={errors.totalArea?.message}
      >
        <Input inputMode="decimal" autoComplete="off" {...register('totalArea')} />
      </FormField>

      <FormField
        label="Área agricultável (ha)"
        required
        errorMessage={errors.agriculturalArea?.message}
      >
        <Input
          inputMode="decimal"
          autoComplete="off"
          {...register('agriculturalArea')}
        />
      </FormField>

      <FormField
        label="Área de vegetação (ha)"
        required
        errorMessage={errors.vegetationArea?.message}
      >
        <Input
          inputMode="decimal"
          autoComplete="off"
          {...register('vegetationArea')}
        />
      </FormField>

      {allocationClientError ? (
        <ErrorMessage
          variant="section"
          title="Alocação de áreas inválida"
          message={AREA_ALLOCATION_MESSAGE}
        />
      ) : null}

      {formError !== null ? (
        <ErrorMessage
          variant="section"
          title="Não foi possível salvar"
          message={formError}
        />
      ) : null}

      <div
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          gap: theme.space[3],
          justifyContent: 'flex-end'
        })}
      >
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Salvar
        </Button>
      </div>
    </form>
  );
}

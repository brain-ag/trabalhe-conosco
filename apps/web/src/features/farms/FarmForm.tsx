import { css, useTheme } from '@emotion/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Button } from '../../components/atoms/Button';
import { Input } from '../../components/atoms/Input';
import { Select } from '../../components/atoms/Select';
import { Spinner } from '../../components/atoms/Spinner';
import { CityCombobox } from '../../components/molecules/CityCombobox';
import { FormField } from '../../components/molecules/FormField';
import { NotificationToast } from '../../components/molecules/NotificationToast';
import { mapFarmApiError } from '../../services/error-mapper';
import type { FarmResponse } from '../../services/types';
import { useCreateFarmMutation, useUpdateFarmMutation } from './api';
import { BRAZILIAN_STATES } from './brazilian-states';
import {
  suggestMissingArea,
  buildAreaAllocationErrorMessage,
  isAreaAllocationExceeded,
  type AreaFieldName
} from './decimal-area';
import {
  AREA_ALLOCATION_MESSAGE,
  FREE_TEXT_MAX_LENGTH,
  farmFormSchema,
  isAreaAllocationFieldError,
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
] as const satisfies readonly AreaFieldName[];

const AREA_CALC_DELAY_MS = 280;

const AREA_FIELD_LABELS: Record<AreaFieldName, string> = {
  totalArea: 'Área total (ha)',
  agriculturalArea: 'Área agricultável (ha)',
  vegetationArea: 'Área de vegetação (ha)'
};

export function FarmForm({
  mode,
  producerId,
  farmId,
  initialValues,
  onCancel,
  onSuccess
}: FarmFormProps) {
  const theme = useTheme();
  const cityFieldId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const [calculatingAreaField, setCalculatingAreaField] =
    useState<AreaFieldName | null>(null);
  const calcTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [createFarm, createState] = useCreateFarmMutation();
  const [updateFarm, updateState] = useUpdateFarmMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    getValues,
    setValue,
    watch,
    control,
    trigger,
    formState: { errors }
  } = useForm<FarmFormValues>({
    resolver: zodResolver(farmFormSchema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: initialValues ?? emptyValues
  });

  const selectedState = watch('state');
  const watchedTotalArea = useWatch({ control, name: 'totalArea' });
  const watchedAgriculturalArea = useWatch({
    control,
    name: 'agriculturalArea'
  });
  const watchedVegetationArea = useWatch({
    control,
    name: 'vegetationArea'
  });
  const previousStateRef = useRef(selectedState);

  const liveAllocationMessage = useMemo(() => {
    const total =
      typeof watchedTotalArea === 'string' ? watchedTotalArea.trim() : '';
    const agricultural =
      typeof watchedAgriculturalArea === 'string'
        ? watchedAgriculturalArea.trim()
        : '';
    const vegetation =
      typeof watchedVegetationArea === 'string'
        ? watchedVegetationArea.trim()
        : '';

    if (
      total.length === 0 ||
      agricultural.length === 0 ||
      vegetation.length === 0
    ) {
      return null;
    }

    const exceeded = isAreaAllocationExceeded(total, agricultural, vegetation);
    if (exceeded !== true) {
      return null;
    }

    return (
      buildAreaAllocationErrorMessage(total, agricultural, vegetation) ??
      AREA_ALLOCATION_MESSAGE
    );
  }, [watchedTotalArea, watchedAgriculturalArea, watchedVegetationArea]);

  const allocationClientError =
    liveAllocationMessage !== null ||
    isAreaAllocationFieldError(errors.totalArea?.message) ||
    isAreaAllocationFieldError(errors.agriculturalArea?.message) ||
    isAreaAllocationFieldError(errors.vegetationArea?.message);

  const allocationFeedbackMessage =
    liveAllocationMessage ??
    (isAreaAllocationFieldError(errors.totalArea?.message)
      ? errors.totalArea?.message
      : undefined) ??
    (isAreaAllocationFieldError(errors.agriculturalArea?.message)
      ? errors.agriculturalArea?.message
      : undefined) ??
    (isAreaAllocationFieldError(errors.vegetationArea?.message)
      ? errors.vegetationArea?.message
      : undefined) ??
    AREA_ALLOCATION_MESSAGE;

  useEffect(() => {
    if (initialValues !== undefined) {
      reset(initialValues);
      setCalculatingAreaField(null);
      previousStateRef.current = initialValues.state;
    }
  }, [initialValues, reset]);

  useEffect(() => {
    if (previousStateRef.current === selectedState) {
      return;
    }

    const previous = previousStateRef.current;
    previousStateRef.current = selectedState;

    // Skip hydration empty -> initial UF so edit mode keeps the city.
    if (previous.trim().length === 0) {
      return;
    }

    setValue('city', '', { shouldDirty: true, shouldValidate: false });
  }, [selectedState, setValue]);

  useEffect(() => {
    return () => {
      if (calcTimeoutRef.current !== null) {
        clearTimeout(calcTimeoutRef.current);
      }
    };
  }, []);

  const previousAllocationMessageRef = useRef<string | null | undefined>(
    undefined
  );

  useEffect(() => {
    // Skip first run so empty create forms do not show required-field errors on mount.
    if (previousAllocationMessageRef.current === undefined) {
      previousAllocationMessageRef.current = liveAllocationMessage;
      return;
    }

    if (previousAllocationMessageRef.current === liveAllocationMessage) {
      return;
    }

    previousAllocationMessageRef.current = liveAllocationMessage;
    // Re-validate when allocation feedback appears or clears after a prior excess.
    void trigger(['totalArea', 'agriculturalArea', 'vegetationArea']);
  }, [liveAllocationMessage, trigger]);

  const clearPendingCalculation = () => {
    if (calcTimeoutRef.current !== null) {
      clearTimeout(calcTimeoutRef.current);
      calcTimeoutRef.current = null;
    }
  };

  const autocompleteMissingArea = () => {
    const suggestion = suggestMissingArea({
      totalArea: getValues('totalArea'),
      agriculturalArea: getValues('agriculturalArea'),
      vegetationArea: getValues('vegetationArea')
    });

    if (suggestion === null) {
      return;
    }

    if (getValues(suggestion.field).trim() === suggestion.value) {
      return;
    }

    clearPendingCalculation();
    setCalculatingAreaField(suggestion.field);

    calcTimeoutRef.current = setTimeout(() => {
      setValue(suggestion.field, suggestion.value, {
        shouldDirty: true,
        shouldValidate: true
      });
      setCalculatingAreaField(null);
      calcTimeoutRef.current = null;
    }, AREA_CALC_DELAY_MS);
  };

  const registerAreaField = (field: AreaFieldName) =>
    register(field, {
      onBlur: autocompleteMissingArea
    });

  const areaHelperText = (field: AreaFieldName): string | undefined => {
    if (field !== 'totalArea') {
      return undefined;
    }

    return 'Até 2 casas decimais (ex.: 1250.50). Com dois campos preenchidos, o terceiro é calculado.';
  };

  const renderAreaField = (field: AreaFieldName) => {
    const calculating = calculatingAreaField === field;
    const registration = registerAreaField(field);
    const fieldError = errors[field]?.message;
    // Allocation feedback is shown once via toast to avoid duplicate field messages.
    const errorMessage = isAreaAllocationFieldError(fieldError)
      ? undefined
      : fieldError;

    return (
      <FormField
        key={field}
        label={AREA_FIELD_LABELS[field]}
        required
        helperText={
          calculating ? (
            <span
              role="status"
              aria-live="polite"
              css={css({
                display: 'inline-flex',
                alignItems: 'center',
                gap: theme.space[2]
              })}
            >
              <Spinner size="sm" />
              Calculando…
            </span>
          ) : (
            areaHelperText(field)
          )
        }
        errorMessage={errorMessage}
      >
        <Input
          {...registration}
          inputMode="decimal"
          autoComplete="off"
          readOnly={calculating}
          aria-busy={calculating || undefined}
          aria-readonly={calculating || undefined}
          onKeyDown={(event) => {
            if (calculating) {
              event.preventDefault();
            }
          }}
          onPaste={(event) => {
            if (calculating) {
              event.preventDefault();
            }
          }}
          style={
            calculating
              ? {
                  opacity: 0.6,
                  cursor: 'not-allowed'
                }
              : undefined
          }
        />
      </FormField>
    );
  };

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
        for (const areaField of AREA_FIELDS) {
          setError(areaField, {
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
        <Input
          autoComplete="organization"
          maxLength={FREE_TEXT_MAX_LENGTH}
          {...register('name')}
        />
      </FormField>

      <FormField
        label="Estado"
        required
        errorMessage={errors.state?.message}
      >
        <Select {...register('state')}>
          <option value="" disabled>
            Selecione o estado
          </option>
          {BRAZILIAN_STATES.map((state) => (
            <option key={state.code} value={state.code}>
              {state.code} — {state.name}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Cidade"
        htmlFor={cityFieldId}
        required
        helperText={
          selectedState.trim().length === 0
            ? 'Selecione o estado primeiro.'
            : 'Digite as três primeiras letras da cidade.'
        }
        errorMessage={errors.city?.message}
      >
        <Controller
          name="city"
          control={control}
          render={({ field }) => (
            <CityCombobox
              id={cityFieldId}
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              stateCode={selectedState}
              maxLength={FREE_TEXT_MAX_LENGTH}
              aria-invalid={errors.city !== undefined}
              aria-required
            />
          )}
        />
      </FormField>

      {AREA_FIELDS.map((field) => renderAreaField(field))}

      {allocationClientError ? (
        <NotificationToast
          variant="error"
          title="Alocação de áreas inválida"
          message={allocationFeedbackMessage}
        />
      ) : null}

      {formError !== null ? (
        <NotificationToast
          variant="error"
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
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={allocationClientError}
          aria-disabled={allocationClientError || undefined}
          title={
            allocationClientError
              ? allocationFeedbackMessage
              : undefined
          }
        >
          Salvar
        </Button>
      </div>
    </form>
  );
}

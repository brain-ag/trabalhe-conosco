import { css, useTheme } from '@emotion/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/atoms/Button';
import { Input } from '../../components/atoms/Input';
import { NotificationToast } from '../../components/molecules/NotificationToast';
import { FormField } from '../../components/molecules/FormField';
import { mapProducerApiError } from '../../services/error-mapper';
import type { ProducerResponse } from '../../services/types';
import {
  useCreateProducerMutation,
  useUpdateProducerMutation
} from './api';
import { producerFormSchema, FREE_TEXT_MAX_LENGTH, type ProducerFormValues } from './schema';

export interface ProducerFormProps {
  mode: 'create' | 'edit';
  producerId?: string;
  initialValues?: ProducerFormValues;
  onCancel: () => void;
  onSuccess: (producer: ProducerResponse) => void;
}

export function ProducerForm({
  mode,
  producerId,
  initialValues,
  onCancel,
  onSuccess
}: ProducerFormProps) {
  const theme = useTheme();
  const [formError, setFormError] = useState<string | null>(null);
  const [createProducer, createState] = useCreateProducerMutation();
  const [updateProducer, updateState] = useUpdateProducerMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors }
  } = useForm<ProducerFormValues>({
    resolver: zodResolver(producerFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: initialValues ?? { name: '', document: '' }
  });

  useEffect(() => {
    if (initialValues !== undefined) {
      reset(initialValues);
    }
  }, [initialValues, reset]);

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);

    try {
      let producer;
      if (mode === 'create') {
        producer = await createProducer({
          name: values.name.trim(),
          document: values.document.trim()
        }).unwrap();
      } else {
        if (producerId === undefined) {
          setFormError('Identificador do produtor ausente.');
          return;
        }

        producer = await updateProducer({
          producerId,
          body: {
            name: values.name.trim(),
            document: values.document.trim()
          }
        }).unwrap();
      }

      onSuccess(producer);
    } catch (error) {
      const mapped = mapProducerApiError(error);
      let assignedField = false;

      for (const [field, message] of Object.entries(mapped.fieldErrors)) {
        if (field === 'name' || field === 'document') {
          setError(field, { type: 'server', message });
          assignedField = true;
        }
      }

      if (!assignedField || mapped.code === 'DOCUMENT_ALREADY_EXISTS') {
        setFormError(mapped.message);
      } else if (Object.keys(mapped.fieldErrors).length === 0) {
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
        maxWidth: '32rem'
      })}
    >
      <FormField
        label="Nome"
        required
        errorMessage={errors.name?.message}
      >
        <Input
          autoComplete="name"
          maxLength={FREE_TEXT_MAX_LENGTH}
          {...register('name')}
        />
      </FormField>

      <FormField
        label="CPF ou CNPJ"
        required
        helperText="Use CPF ou CNPJ. Dígitos ou máscara padrão são aceitos."
        errorMessage={errors.document?.message}
      >
        <Input
          inputMode="numeric"
          autoComplete="off"
          maxLength={18}
          {...register('document')}
        />
      </FormField>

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
        <Button type="submit" loading={isSubmitting}>
          Salvar
        </Button>
      </div>
    </form>
  );
}

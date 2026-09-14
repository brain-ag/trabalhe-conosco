import { css, useTheme } from '@emotion/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../components/atoms/Button';
import { Input } from '../../components/atoms/Input';
import { ErrorMessage } from '../../components/molecules/ErrorMessage';
import { FormField } from '../../components/molecules/FormField';
import { mapHarvestApiError } from '../../services/error-mapper';
import {
  useCreateHarvestMutation,
  useUpdateHarvestMutation
} from './api';
import { harvestFormSchema, FREE_TEXT_MAX_LENGTH, type HarvestFormValues } from './schema';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type HarvestFormMode =
  | { kind: 'create'; farmId: string }
  | { kind: 'edit'; farmId: string; harvestId: string; label: string };

export interface HarvestFormDialogProps {
  open: boolean;
  mode: HarvestFormMode | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export function HarvestFormDialog({
  open,
  mode,
  onClose,
  onSuccess
}: HarvestFormDialogProps) {
  const theme = useTheme();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const [createHarvest, createState] = useCreateHarvestMutation();
  const [updateHarvest, updateState] = useUpdateHarvestMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
    clearErrors
  } = useForm<HarvestFormValues>({
    resolver: zodResolver(harvestFormSchema),
    defaultValues: { label: '' }
  });

  useEffect(() => {
    if (!open || mode === null) {
      return;
    }

    reset({ label: mode.kind === 'edit' ? mode.label : '' });
    clearErrors();
  }, [open, mode, reset, clearErrors]);

  useEffect(() => {
    if (!open) {
      return;
    }

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const dialog = dialogRef.current;
    const firstInput = dialog?.querySelector<HTMLElement>('input');
    (firstInput ?? dialog)?.focus();

    return () => {
      previouslyFocusedRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isSubmitting) {
          return;
        }
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab' || dialogRef.current === null) {
        return;
      }

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((element) => !element.hasAttribute('disabled'));

      if (focusable.length === 0) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (first === undefined || last === undefined) {
        return;
      }

      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || active === dialogRef.current) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, isSubmitting]);

  if (!open || mode === null) {
    return null;
  }

  const title =
    mode.kind === 'create' ? 'Adicionar safra' : 'Editar safra';

  const submitHarvest = (values: HarvestFormValues): void => {
    void (async () => {
      clearErrors('root');
      try {
        if (mode.kind === 'create') {
          await createHarvest({
            farmId: mode.farmId,
            body: { label: values.label }
          }).unwrap();
        } else {
          await updateHarvest({
            harvestId: mode.harvestId,
            farmId: mode.farmId,
            body: { label: values.label }
          }).unwrap();
        }
        onSuccess?.();
        onClose();
      } catch (failure) {
        const mapped = mapHarvestApiError(failure);
        if (mapped.fieldErrors.label !== undefined) {
          setError('label', { message: mapped.fieldErrors.label });
          return;
        }
        setError('root', { message: mapped.message });
      }
    })();
  };

  return (
    <div
      css={css({
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: theme.space[4]
      })}
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!isSubmitting) {
            onClose();
          }
        }}
        css={css({
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(31, 41, 51, 0.45)'
        })}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        css={css({
          position: 'relative',
          width: '100%',
          maxWidth: '28rem',
          borderRadius: theme.radius.md,
          border: `1px solid ${theme.color.border.default}`,
          backgroundColor: theme.color.background.surface,
          padding: theme.space[6],
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[4],
          boxShadow: '0 10px 30px rgba(31, 41, 51, 0.18)'
        })}
      >
        <h2
          id={titleId}
          css={css({
            margin: 0,
            fontSize: theme.typography.h3.fontSize,
            fontWeight: theme.typography.h3.fontWeight,
            lineHeight: theme.typography.h3.lineHeight
          })}
        >
          {title}
        </h2>

        <form
          onSubmit={(event) => {
            void handleSubmit(submitHarvest)(event);
          }}
          noValidate
          css={css({
            display: 'flex',
            flexDirection: 'column',
            gap: theme.space[4]
          })}
        >
          <FormField
            label="Rótulo da safra"
            required
            errorMessage={errors.label?.message}
            helperText='Exemplo: "Safra 2022"'
          >
            <Input
              autoComplete="off"
              maxLength={FREE_TEXT_MAX_LENGTH}
              {...register('label')}
              disabled={isSubmitting}
            />
          </FormField>

          {errors.root?.message !== undefined ? (
            <ErrorMessage
              variant="inline"
              title="Erro"
              message={errors.root.message}
            />
          ) : null}

          <div
            css={css({
              display: 'flex',
              justifyContent: 'flex-end',
              gap: theme.space[3],
              flexWrap: 'wrap'
            })}
          >
            <Button
              type="button"
              variant="secondary"
              disabled={isSubmitting}
              onClick={onClose}
            >
              Cancelar
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Salvar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

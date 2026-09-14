import { css, useTheme } from '@emotion/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useId, useMemo, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../components/atoms/Button';
import { Input } from '../../components/atoms/Input';
import { ErrorMessage } from '../../components/molecules/ErrorMessage';
import { FormField } from '../../components/molecules/FormField';
import { mapHarvestApiError } from '../../services/error-mapper';
import type { CropResponse } from '../../services/types';
import { useAssociateCropMutation } from './api';
import { formatHarvestDisplayLabel } from './harvest-display';
import {
  cropAssociationSchema,
  FREE_TEXT_MAX_LENGTH,
  type CropAssociationValues
} from './schema';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface AddCropDialogProps {
  open: boolean;
  farmId: string;
  harvestId: string;
  harvestLabel: string;
  existingCrops: CropResponse[];
  onClose: () => void;
  onSuccess?: () => void;
}

export function AddCropDialog({
  open,
  farmId,
  harvestId,
  harvestLabel,
  existingCrops,
  onClose,
  onSuccess
}: AddCropDialogProps) {
  const theme = useTheme();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const [associateCrop, associateState] = useAssociateCropMutation();
  const isSubmitting = associateState.isLoading;

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors },
    clearErrors
  } = useForm<CropAssociationValues>({
    resolver: zodResolver(cropAssociationSchema),
    defaultValues: { name: '' }
  });

  const watchedName = useWatch({ control, name: 'name' });
  const nameValue = typeof watchedName === 'string' ? watchedName : '';

  const obviousDuplicateHint = useMemo(() => {
    const trimmed = nameValue.trim();
    if (trimmed.length === 0) {
      return null;
    }

    const match = existingCrops.find((crop) => crop.name === trimmed);
    if (match === undefined) {
      return null;
    }

    return 'Esta cultura já está nesta safra.';
  }, [nameValue, existingCrops]);

  useEffect(() => {
    if (!open) {
      return;
    }

    reset({ name: '' });
    clearErrors();
  }, [open, reset, clearErrors]);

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

  if (!open) {
    return null;
  }

  const displayLabel = formatHarvestDisplayLabel(harvestLabel);

  const submitAssociation = (values: CropAssociationValues): void => {
    void (async () => {
      clearErrors('root');
      try {
        await associateCrop({
          harvestId,
          farmId,
          body: { name: values.name }
        }).unwrap();
        onSuccess?.();
        onClose();
      } catch (failure) {
        const mapped = mapHarvestApiError(failure);
        if (mapped.fieldErrors.name !== undefined) {
          setError('name', { message: mapped.fieldErrors.name });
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
          Adicionar cultura
        </h2>

        <form
          onSubmit={(event) => {
            void handleSubmit(submitAssociation)(event);
          }}
          noValidate
          css={css({
            display: 'flex',
            flexDirection: 'column',
            gap: theme.space[4]
          })}
        >
          <div
            css={css({
              display: 'flex',
              flexDirection: 'column',
              gap: theme.space[2]
            })}
          >
            <span
              css={css({
                fontSize: theme.typography.small.fontSize,
                fontWeight: 600,
                color: theme.color.text.primary
              })}
            >
              Safra
            </span>
            <p
              css={css({
                margin: 0,
                padding: `${theme.space[2]} ${theme.space[3]}`,
                borderRadius: theme.radius.sm,
                border: `1px solid ${theme.color.border.default}`,
                backgroundColor: theme.color.background.canvas,
                color: theme.color.text.secondary
              })}
            >
              {displayLabel}
            </p>
          </div>

          <FormField
            label="Cultura"
            required
            errorMessage={errors.name?.message}
            helperText={
              errors.name?.message !== undefined
                ? undefined
                : (obviousDuplicateHint ?? undefined)
            }
          >
            <Input
              autoComplete="off"
              placeholder="Ex.: Soja"
              maxLength={FREE_TEXT_MAX_LENGTH}
              {...register('name')}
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
              Adicionar
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

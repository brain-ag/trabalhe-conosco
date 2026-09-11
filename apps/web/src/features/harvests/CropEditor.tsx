import { css, useTheme } from '@emotion/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '../../components/atoms/Button';
import { Input } from '../../components/atoms/Input';
import { ErrorMessage } from '../../components/molecules/ErrorMessage';
import { FormField } from '../../components/molecules/FormField';
import { ConfirmDialog } from '../../components/organisms/ConfirmDialog';
import { mapHarvestApiError } from '../../services/error-mapper';
import type { CropResponse } from '../../services/types';
import {
  useAssociateCropMutation,
  useDisassociateCropMutation
} from './api';
import {
  cropAssociationSchema,
  type CropAssociationValues
} from './schema';

export interface CropEditorProps {
  farmId: string;
  harvestId: string;
  harvestLabel: string;
  crops: CropResponse[];
}

function CropChip({
  crop,
  harvestLabel,
  onRemove
}: {
  crop: CropResponse;
  harvestLabel: string;
  onRemove: () => void;
}) {
  const theme = useTheme();

  return (
    <li
      css={css({
        display: 'inline-flex',
        alignItems: 'center',
        gap: theme.space[2],
        minHeight: '44px',
        padding: `${theme.space[1]} ${theme.space[2]} ${theme.space[1]} ${theme.space[3]}`,
        borderRadius: theme.radius.sm,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.canvas,
        listStyle: 'none'
      })}
    >
      <span>{crop.name}</span>
      <button
        type="button"
        aria-label={`Remover ${crop.name} de ${harvestLabel}`}
        onClick={onRemove}
        css={css({
          appearance: 'none',
          border: 'none',
          background: 'transparent',
          color: theme.color.text.secondary,
          cursor: 'pointer',
          fontSize: theme.typography.body.fontSize,
          fontWeight: 700,
          lineHeight: 1,
          minHeight: '36px',
          minWidth: '36px',
          padding: theme.space[1],
          borderRadius: theme.radius.sm,
          '&:hover': {
            color: theme.color.danger,
            backgroundColor: theme.color.background.surface
          }
        })}
      >
        ×
      </button>
    </li>
  );
}

export function CropEditor({
  farmId,
  harvestId,
  harvestLabel,
  crops
}: CropEditorProps) {
  const theme = useTheme();
  const [associateCrop, associateState] = useAssociateCropMutation();
  const [disassociateCrop, disassociateState] = useDisassociateCropMutation();
  const [removeTarget, setRemoveTarget] = useState<CropResponse | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors }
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

    const match = crops.find((crop) => crop.name === trimmed);
    if (match === undefined) {
      return null;
    }

    return `"${match.name}" já aparece nesta safra. O servidor confirmará ao salvar.`;
  }, [nameValue, crops]);

  const submitAssociation = (values: CropAssociationValues): void => {
    void (async () => {
      setFormError(null);
      try {
        await associateCrop({
          harvestId,
          farmId,
          body: { name: values.name }
        }).unwrap();
        reset({ name: '' });
      } catch (failure) {
        const mapped = mapHarvestApiError(failure);
        if (mapped.fieldErrors.name !== undefined) {
          setError('name', { message: mapped.fieldErrors.name });
        }
        setFormError(mapped.message);
      }
    })();
  };

  return (
    <div
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3]
      })}
    >
      <div
        css={css({
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[2]
        })}
      >
        <h4
          css={css({
            margin: 0,
            fontSize: theme.typography.small.fontSize,
            fontWeight: 600,
            color: theme.color.text.secondary
          })}
        >
          Culturas
        </h4>

        {crops.length === 0 ? (
          <p
            role="status"
            css={css({
              margin: 0,
              color: theme.color.text.secondary,
              fontSize: theme.typography.small.fontSize
            })}
          >
            Nenhuma cultura associada. Adicione a primeira cultura desta safra.
          </p>
        ) : (
          <ul
            css={css({
              margin: 0,
              padding: 0,
              display: 'flex',
              flexWrap: 'wrap',
              gap: theme.space[2]
            })}
          >
            {crops.map((crop) => (
              <CropChip
                key={crop.id}
                crop={crop}
                harvestLabel={harvestLabel}
                onRemove={() => {
                  setRemoveError(null);
                  setRemoveTarget(crop);
                }}
              />
            ))}
          </ul>
        )}
      </div>

      <form
        onSubmit={(event) => {
          void handleSubmit(submitAssociation)(event);
        }}
        noValidate
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: theme.space[2]
        })}
      >
        <div css={css({ flex: '1 1 12rem', minWidth: '10rem' })}>
          <FormField
            label="Adicionar cultura"
            required
            errorMessage={errors.name?.message}
            helperText={obviousDuplicateHint ?? undefined}
          >
            <Input
              autoComplete="off"
              placeholder="Ex.: Soja"
              {...register('name')}
              disabled={associateState.isLoading}
            />
          </FormField>
        </div>
        <Button type="submit" loading={associateState.isLoading}>
          Adicionar
        </Button>
      </form>

      {formError !== null ? (
        <ErrorMessage variant="inline" title="Erro" message={formError} />
      ) : null}

      <ConfirmDialog
        open={removeTarget !== null}
        title="Remover cultura"
        description={
          removeError === null
            ? `Remover a associação de ${removeTarget?.name ?? ''} em ${harvestLabel}?`
            : `Remover a associação de ${removeTarget?.name ?? ''} em ${harvestLabel}? Erro: ${removeError}`
        }
        confirmLabel={
          disassociateState.isLoading ? 'Removendo…' : 'Remover'
        }
        cancelLabel="Cancelar"
        onCancel={() => {
          if (disassociateState.isLoading) {
            return;
          }
          setRemoveTarget(null);
          setRemoveError(null);
        }}
        onConfirm={() => {
          if (removeTarget === null || disassociateState.isLoading) {
            return;
          }
          void (async () => {
            setRemoveError(null);
            try {
              await disassociateCrop({
                harvestId,
                farmId,
                cropId: removeTarget.id
              }).unwrap();
              setRemoveTarget(null);
            } catch (failure) {
              const mapped = mapHarvestApiError(failure);
              setRemoveError(mapped.message);
            }
          })();
        }}
      />
    </div>
  );
}

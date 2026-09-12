import { css, useTheme } from '@emotion/react';
import { useState } from 'react';
import { Button } from '../../components/atoms/Button';
import { ConfirmDialog } from '../../components/organisms/ConfirmDialog';
import { mapHarvestApiError } from '../../services/error-mapper';
import type { CropResponse } from '../../services/types';
import { useDisassociateCropMutation } from './api';
import { CropChip } from './CropChip';

export interface CropEditorProps {
  farmId: string;
  harvestId: string;
  harvestLabel: string;
  crops: CropResponse[];
  editing: boolean;
  onAddCrop: () => void;
}

export function CropEditor({
  farmId,
  harvestId,
  harvestLabel,
  crops,
  editing,
  onAddCrop
}: CropEditorProps) {
  const theme = useTheme();
  const [disassociateCrop, disassociateState] = useDisassociateCropMutation();
  const [removeTarget, setRemoveTarget] = useState<CropResponse | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const cropCountLabel =
    crops.length === 1 ? '1 cultura' : `${String(crops.length)} culturas`;

  return (
    <div
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3]
      })}
    >
      {crops.length === 0 ? (
        <p
          role="status"
          css={css({
            margin: 0,
            color: theme.color.text.secondary,
            fontSize: theme.typography.small.fontSize
          })}
        >
          {editing
            ? 'Nenhuma cultura associada. Adicione a primeira cultura desta safra.'
            : 'Nenhuma cultura associada.'}
        </p>
      ) : (
        <ul
          aria-label={cropCountLabel}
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
              removable={editing}
              onRemove={
                editing
                  ? () => {
                      setRemoveError(null);
                      setRemoveTarget(crop);
                    }
                  : undefined
              }
            />
          ))}
        </ul>
      )}

      {editing ? (
        <div>
          <Button type="button" variant="secondary" onClick={onAddCrop}>
            + Adicionar cultura
          </Button>
        </div>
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

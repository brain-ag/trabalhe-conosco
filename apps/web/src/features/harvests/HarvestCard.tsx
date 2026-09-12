import { css, useTheme } from '@emotion/react';
import { useState } from 'react';
import { Button } from '../../components/atoms/Button';
import { ActionMenu } from '../../components/molecules/ActionMenu';
import { ConfirmDialog } from '../../components/organisms/ConfirmDialog';
import { mapHarvestApiError } from '../../services/error-mapper';
import type { HarvestResponse } from '../../services/types';
import { AddCropDialog } from './AddCropDialog';
import { useDeleteHarvestMutation } from './api';
import { CropEditor } from './CropEditor';
import { formatHarvestDisplayLabel } from './harvest-display';

export interface HarvestCardProps {
  farmId: string;
  harvest: HarvestResponse;
  onEditLabel: (harvest: HarvestResponse) => void;
}

export function HarvestCard({
  farmId,
  harvest,
  onEditLabel
}: HarvestCardProps) {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [addCropOpen, setAddCropOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteHarvest, deleteState] = useDeleteHarvestMutation();

  const displayLabel = formatHarvestDisplayLabel(harvest.label);
  const cropCount =
    harvest.crops.length === 1
      ? '1 cultura'
      : `${String(harvest.crops.length)} culturas`;

  return (
    <article
      aria-labelledby={`harvest-${harvest.id}-title`}
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3],
        padding: theme.space[4],
        borderRadius: theme.radius.lg,
        border: `1px solid ${
          editing ? theme.color.brand.accent : theme.color.border.default
        }`,
        backgroundColor: theme.color.background.surface,
        boxShadow: theme.shadow.card
      })}
    >
      <div
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.space[2]
        })}
      >
        <div
          css={css({
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'baseline',
            gap: theme.space[3],
            minWidth: 0,
            flex: '1 1 auto'
          })}
        >
          <h3
            id={`harvest-${harvest.id}-title`}
            css={css({
              margin: 0,
              fontSize: theme.typography.h3.fontSize,
              fontWeight: theme.typography.h3.fontWeight,
              lineHeight: theme.typography.h3.lineHeight
            })}
          >
            {displayLabel}
          </h3>
          <span
            css={css({
              color: theme.color.text.secondary,
              fontSize: theme.typography.small.fontSize
            })}
          >
            {cropCount}
          </span>
          {editing ? (
            <span
              css={css({
                color: theme.color.brand.primary,
                fontSize: theme.typography.small.fontSize,
                fontWeight: 600
              })}
            >
              Editando
            </span>
          ) : null}
        </div>

        {editing ? (
          <div
            css={css({
              display: 'flex',
              flexWrap: 'wrap',
              gap: theme.space[2]
            })}
          >
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                onEditLabel(harvest);
              }}
            >
              Alterar rótulo
            </Button>
            <Button
              type="button"
              onClick={() => {
                setEditing(false);
              }}
            >
              Concluir
            </Button>
          </div>
        ) : (
          <ActionMenu
            label={`Ações da safra ${displayLabel}`}
            items={[
              {
                id: 'edit',
                label: 'Editar safra',
                onSelect: () => {
                  setEditing(true);
                }
              },
              {
                id: 'add-crop',
                label: 'Adicionar cultura',
                onSelect: () => {
                  setAddCropOpen(true);
                }
              },
              {
                id: 'delete',
                label: 'Excluir safra',
                tone: 'danger',
                onSelect: () => {
                  setDeleteError(null);
                  setConfirmOpen(true);
                }
              }
            ]}
          />
        )}
      </div>

      <CropEditor
        farmId={farmId}
        harvestId={harvest.id}
        harvestLabel={harvest.label}
        crops={harvest.crops}
        editing={editing}
        onAddCrop={() => {
          setAddCropOpen(true);
        }}
      />

      <AddCropDialog
        open={addCropOpen}
        farmId={farmId}
        harvestId={harvest.id}
        harvestLabel={harvest.label}
        existingCrops={harvest.crops}
        onClose={() => {
          setAddCropOpen(false);
        }}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Excluir safra"
        description={
          deleteError === null
            ? `Tem certeza que deseja excluir ${harvest.label}? Associações de culturas desta safra serão removidas.`
            : `Tem certeza que deseja excluir ${harvest.label}? Associações de culturas desta safra serão removidas. Erro: ${deleteError}`
        }
        confirmLabel={deleteState.isLoading ? 'Excluindo…' : 'Excluir'}
        cancelLabel="Cancelar"
        onCancel={() => {
          if (deleteState.isLoading) {
            return;
          }
          setConfirmOpen(false);
          setDeleteError(null);
        }}
        onConfirm={() => {
          if (deleteState.isLoading) {
            return;
          }
          void (async () => {
            setDeleteError(null);
            try {
              await deleteHarvest({
                harvestId: harvest.id,
                farmId
              }).unwrap();
              setConfirmOpen(false);
            } catch (failure) {
              const mapped = mapHarvestApiError(failure);
              setDeleteError(mapped.message);
            }
          })();
        }}
      />
    </article>
  );
}

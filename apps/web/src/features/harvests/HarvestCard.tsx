import { css, useTheme } from '@emotion/react';
import { useState } from 'react';
import { Button } from '../../components/atoms/Button';
import { ConfirmDialog } from '../../components/organisms/ConfirmDialog';
import { mapHarvestApiError } from '../../services/error-mapper';
import type { HarvestResponse } from '../../services/types';
import { useDeleteHarvestMutation } from './api';
import { CropEditor } from './CropEditor';

export interface HarvestCardProps {
  farmId: string;
  harvest: HarvestResponse;
  onEdit: (harvest: HarvestResponse) => void;
}

export function HarvestCard({ farmId, harvest, onEdit }: HarvestCardProps) {
  const theme = useTheme();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteHarvest, deleteState] = useDeleteHarvestMutation();

  return (
    <article
      aria-labelledby={`harvest-${harvest.id}-title`}
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3],
        padding: theme.space[4],
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.surface
      })}
    >
      <div
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: theme.space[3]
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
          {harvest.label}
        </h3>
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
              onEdit(harvest);
            }}
          >
            Editar
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => {
              setDeleteError(null);
              setConfirmOpen(true);
            }}
          >
            Excluir
          </Button>
        </div>
      </div>

      <CropEditor
        farmId={farmId}
        harvestId={harvest.id}
        harvestLabel={harvest.label}
        crops={harvest.crops}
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

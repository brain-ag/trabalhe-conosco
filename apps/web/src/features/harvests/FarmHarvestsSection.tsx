import { css, useTheme } from '@emotion/react';
import { useMemo, useState } from 'react';
import { Button } from '../../components/atoms/Button';
import { EmptyState } from '../../components/molecules/EmptyState';
import { ErrorMessage } from '../../components/molecules/ErrorMessage';
import { LoadingState } from '../../components/molecules/LoadingState';
import type { HarvestResponse } from '../../services/types';
import { useListFarmHarvestsQuery } from './api';
import { HarvestCard } from './HarvestCard';
import {
  HarvestFormDialog,
  type HarvestFormMode
} from './HarvestFormDialog';
import { sortHarvestsNewestFirst } from './harvest-display';

export interface FarmHarvestsSectionProps {
  farmId: string;
}

export function FarmHarvestsSection({ farmId }: FarmHarvestsSectionProps) {
  const theme = useTheme();
  const { data, isLoading, isError, refetch } = useListFarmHarvestsQuery(farmId);
  const [formMode, setFormMode] = useState<HarvestFormMode | null>(null);

  const harvests = useMemo(
    () => (data === undefined ? [] : sortHarvestsNewestFirst(data)),
    [data]
  );

  const openCreate = () => {
    setFormMode({ kind: 'create', farmId });
  };

  const openEdit = (harvest: HarvestResponse) => {
    setFormMode({
      kind: 'edit',
      farmId,
      harvestId: harvest.id,
      label: harvest.label
    });
  };

  const sectionTitle =
    !isLoading && !isError && data !== undefined
      ? `Safras (${String(data.length)})`
      : 'Safras';

  return (
    <section
      aria-labelledby="farm-harvests-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3]
      })}
    >
      <div
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.space[3]
        })}
      >
        <h2
          id="farm-harvests-title"
          css={css({
            margin: 0,
            fontSize: theme.typography.h2.fontSize,
            fontWeight: theme.typography.h2.fontWeight,
            lineHeight: theme.typography.h2.lineHeight
          })}
        >
          {sectionTitle}
        </h2>
        {!isLoading && !isError && data !== undefined && data.length > 0 ? (
          <Button type="button" onClick={openCreate}>
            + Nova safra
          </Button>
        ) : null}
      </div>

      {isLoading ? <LoadingState message="Carregando safras…" /> : null}

      {!isLoading && isError ? (
        <div
          css={css({
            display: 'flex',
            flexDirection: 'column',
            gap: theme.space[3]
          })}
        >
          <ErrorMessage
            variant="section"
            title="Erro"
            message="Não foi possível carregar as safras desta fazenda."
          />
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : null}

      {!isLoading && !isError && data?.length === 0 ? (
        <EmptyState
          title="Nenhuma safra cadastrada"
          description="Cadastre a primeira safra desta fazenda e associe as culturas plantadas."
          action={
            <Button type="button" onClick={openCreate}>
              + Nova safra
            </Button>
          }
        />
      ) : null}

      {!isLoading && !isError && harvests.length > 0 ? (
        <div
          css={css({
            display: 'flex',
            flexDirection: 'column',
            gap: theme.space[3]
          })}
        >
          {harvests.map((harvest) => (
            <HarvestCard
              key={harvest.id}
              farmId={farmId}
              harvest={harvest}
              onEditLabel={openEdit}
            />
          ))}
        </div>
      ) : null}

      <HarvestFormDialog
        open={formMode !== null}
        mode={formMode}
        onClose={() => {
          setFormMode(null);
        }}
      />
    </section>
  );
}

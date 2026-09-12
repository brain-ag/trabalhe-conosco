import { css, useTheme } from '@emotion/react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/atoms/Button';
import {
  DeleteIcon,
  EditIcon,
  IconButton
} from '../components/atoms/IconButton';
import { Breadcrumbs } from '../components/molecules/Breadcrumbs';
import { ErrorMessage } from '../components/molecules/ErrorMessage';
import { LoadingState } from '../components/molecules/LoadingState';
import { ConfirmDialog } from '../components/organisms/ConfirmDialog';
import {
  DetailHeroHeader,
  entityInitials
} from '../components/organisms/DetailHeroHeader';
import {
  useDeleteFarmMutation,
  useGetFarmQuery
} from '../features/farms/api';
import { FarmAreaSummary } from '../features/farms/FarmAreaSummary';
import { FarmHarvestsSection } from '../features/harvests/FarmHarvestsSection';
import { useGetProducerQuery } from '../features/producers/api';
import {
  SuccessFlash
} from '../features/producers/SuccessFlash';
import { mapFarmApiError, isNotFoundQueryError } from '../services/error-mapper';
import type { FarmLocationState, ProducerLocationState } from '../services/types';

function readFarmFlash(
  state: FarmLocationState | null | undefined
): string | null {
  return state?.flash?.message ?? null;
}

export function FarmDetailPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { farmId = '' } = useParams<{ farmId: string }>();
  const flash = readFarmFlash(location.state as FarmLocationState | null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const {
    data: farm,
    isLoading,
    isError,
    error,
    refetch
  } = useGetFarmQuery(farmId, { skip: farmId.length === 0 });

  const {
    data: producer,
    isLoading: producerLoading
  } = useGetProducerQuery(farm?.producerId ?? '', {
    skip: farm === undefined
  });

  const [deleteFarm, deleteState] = useDeleteFarmMutation();

  if (isLoading) {
    return (
      <section aria-labelledby="farm-detail-title">
        <h1 id="farm-detail-title">Fazenda</h1>
        <LoadingState message="Carregando fazenda…" />
      </section>
    );
  }

  const notFound = isNotFoundQueryError(error);

  if (isError || farm === undefined) {
    return (
      <section
        aria-labelledby="farm-detail-title"
        css={css({
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[4]
        })}
      >
        <h1 id="farm-detail-title">Fazenda</h1>
        <ErrorMessage
          variant="page"
          title={notFound ? 'Fazenda não encontrada' : 'Erro'}
          message={
            notFound
              ? 'A fazenda solicitada não existe ou foi removida.'
              : 'Não foi possível carregar a fazenda.'
          }
        />
        {!notFound ? (
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        ) : null}
        <Link to="/producers">Voltar para produtores</Link>
      </section>
    );
  }

  const producerName = producer?.name ?? (producerLoading ? '…' : 'Produtor');
  const producerLink = `/producers/${farm.producerId}`;

  return (
    <section
      aria-labelledby="farm-detail-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[6]
      })}
    >
      <div
        css={css({
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[3]
        })}
      >
        <Breadcrumbs
          items={[
            { label: 'Produtores', to: '/producers' },
            { label: producerName, to: producerLink },
            { label: farm.name }
          ]}
        />

        {flash !== null ? <SuccessFlash message={flash} /> : null}

        <DetailHeroHeader
          title={farm.name}
          titleId="farm-detail-title"
          initials={entityInitials(farm.name)}
          meta={
            <>
              <p css={css({ margin: 0 })}>
                {farm.city} / {farm.state}
              </p>
              <p css={css({ margin: `${theme.space[1]} 0 0` })}>
                Produtor:{' '}
                <Link to={producerLink}>{producerName}</Link>
              </p>
            </>
          }
          actions={
            <>
              <IconButton
                type="button"
                variant="secondary"
                aria-label="Editar"
                onClick={() => {
                  void navigate(`/farms/${farm.id}/edit`);
                }}
              >
                <EditIcon />
              </IconButton>
              <IconButton
                type="button"
                variant="danger"
                aria-label="Excluir"
                onClick={() => {
                  setDeleteError(null);
                  setConfirmOpen(true);
                }}
              >
                <DeleteIcon />
              </IconButton>
            </>
          }
        />
      </div>

      <FarmAreaSummary
        totalArea={farm.totalArea}
        agriculturalArea={farm.agriculturalArea}
        vegetationArea={farm.vegetationArea}
      />

      <FarmHarvestsSection farmId={farm.id} />

      <ConfirmDialog
        open={confirmOpen}
        title="Excluir fazenda"
        description={
          deleteError === null
            ? `Tem certeza que deseja excluir ${farm.name}? Safras e associações de culturas vinculadas a esta fazenda serão removidas.`
            : `Tem certeza que deseja excluir ${farm.name}? Safras e associações de culturas vinculadas a esta fazenda serão removidas. Erro: ${deleteError}`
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
              await deleteFarm({
                farmId: farm.id,
                producerId: farm.producerId
              }).unwrap();
              const state: ProducerLocationState = {
                flash: {
                  kind: 'deleted',
                  message: 'Fazenda excluída com sucesso.'
                }
              };
              setConfirmOpen(false);
              void navigate(`/producers/${farm.producerId}`, { state });
            } catch (deleteFailure) {
              const mapped = mapFarmApiError(deleteFailure);
              setDeleteError(mapped.message);
            }
          })();
        }}
      />
    </section>
  );
}

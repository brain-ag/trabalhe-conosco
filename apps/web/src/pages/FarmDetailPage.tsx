import { css, useTheme } from '@emotion/react';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/atoms/Button';
import { EmptyState } from '../components/molecules/EmptyState';
import { ErrorMessage } from '../components/molecules/ErrorMessage';
import { LoadingState } from '../components/molecules/LoadingState';
import { ConfirmDialog } from '../components/organisms/ConfirmDialog';
import {
  useDeleteFarmMutation,
  useGetFarmQuery
} from '../features/farms/api';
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
        <nav aria-label="Trilha de navegação">
          <Link to="/producers">Produtores</Link>
          <span aria-hidden="true"> / </span>
          <Link to={producerLink}>{producerName}</Link>
          <span aria-hidden="true"> / </span>
          <span>{farm.name}</span>
        </nav>

        {flash !== null ? <SuccessFlash message={flash} /> : null}

        <div
          css={css({
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: theme.space[3]
          })}
        >
          <div>
            <h1
              id="farm-detail-title"
              css={css({
                margin: 0,
                fontSize: theme.typography.h1.fontSize,
                fontWeight: theme.typography.h1.fontWeight,
                lineHeight: theme.typography.h1.lineHeight
              })}
            >
              {farm.name}
            </h1>
            <p
              css={css({
                margin: `${theme.space[2]} 0 0`,
                color: theme.color.text.secondary
              })}
            >
              {farm.city} / {farm.state}
            </p>
            <p
              css={css({
                margin: `${theme.space[1]} 0 0`,
                color: theme.color.text.secondary
              })}
            >
              Produtor:{' '}
              <Link to={producerLink}>{producerName}</Link>
            </p>
          </div>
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
                void navigate(`/farms/${farm.id}/edit`);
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
      </div>

      <section
        aria-labelledby="farm-areas-title"
        css={css({
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[2]
        })}
      >
        <h2
          id="farm-areas-title"
          css={css({
            margin: 0,
            fontSize: theme.typography.h2.fontSize,
            fontWeight: theme.typography.h2.fontWeight,
            lineHeight: theme.typography.h2.lineHeight
          })}
        >
          Áreas (ha)
        </h2>
        <dl
          css={css({
            margin: 0,
            display: 'grid',
            gap: theme.space[2],
            gridTemplateColumns: '1fr',
            '@media (min-width: 640px)': {
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))'
            }
          })}
        >
          <div>
            <dt
              css={css({
                color: theme.color.text.secondary,
                fontSize: theme.typography.small.fontSize
              })}
            >
              Total
            </dt>
            <dd css={css({ margin: 0, fontWeight: 600 })}>{farm.totalArea}</dd>
          </div>
          <div>
            <dt
              css={css({
                color: theme.color.text.secondary,
                fontSize: theme.typography.small.fontSize
              })}
            >
              Agricultável
            </dt>
            <dd css={css({ margin: 0, fontWeight: 600 })}>
              {farm.agriculturalArea}
            </dd>
          </div>
          <div>
            <dt
              css={css({
                color: theme.color.text.secondary,
                fontSize: theme.typography.small.fontSize
              })}
            >
              Vegetação
            </dt>
            <dd css={css({ margin: 0, fontWeight: 600 })}>
              {farm.vegetationArea}
            </dd>
          </div>
        </dl>
      </section>

      <section
        aria-labelledby="farm-harvests-title"
        css={css({
          display: 'flex',
          flexDirection: 'column',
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
          Safras
        </h2>
        <EmptyState
          title="Gestão de safras em breve"
          description="As safras desta fazenda serão gerenciadas a partir desta tela na próxima etapa. Nenhuma ação de safra está disponível ainda."
        />
      </section>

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

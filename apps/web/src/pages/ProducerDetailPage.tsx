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
import {
  DetailHeroHeader,
  entityInitials
} from '../components/organisms/DetailHeroHeader';
import { ConfirmDialog } from '../components/organisms/ConfirmDialog';
import { ProducerFarmsSection } from '../features/farms/ProducerFarmsSection';
import {
  useDeleteProducerMutation,
  useGetProducerQuery
} from '../features/producers/api';
import { describeProducerDocument } from '../features/producers/document';
import {
  readProducerFlash,
  SuccessFlash
} from '../features/producers/SuccessFlash';
import { mapProducerApiError, isNotFoundQueryError } from '../services/error-mapper';
import type { ProducerLocationState } from '../services/types';

export function ProducerDetailPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { producerId = '' } = useParams<{ producerId: string }>();
  const flash = readProducerFlash(location.state as ProducerLocationState | null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { data, isLoading, isError, error, refetch } = useGetProducerQuery(producerId, {
    skip: producerId.length === 0
  });
  const [deleteProducer, deleteState] = useDeleteProducerMutation();

  if (isLoading) {
    return (
      <section aria-labelledby="producer-detail-title">
        <h1 id="producer-detail-title">Produtor</h1>
        <LoadingState message="Carregando produtor…" />
      </section>
    );
  }

  const notFound = isNotFoundQueryError(error);

  if (isError || data === undefined) {
    return (
      <section
        aria-labelledby="producer-detail-title"
        css={css({
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[4]
        })}
      >
        <h1 id="producer-detail-title">Produtor</h1>
        <ErrorMessage
          variant="page"
          title={notFound ? 'Produtor não encontrado' : 'Erro'}
          message={
            notFound
              ? 'O produtor solicitado não existe ou foi removido.'
              : 'Não foi possível carregar o produtor.'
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

  return (
    <section
      aria-labelledby="producer-detail-title"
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
            { label: data.name }
          ]}
        />

        {flash !== null ? <SuccessFlash message={flash} /> : null}

        <DetailHeroHeader
          title={data.name}
          titleId="producer-detail-title"
          initials={entityInitials(data.name)}
          meta={
            <p css={css({ margin: 0 })}>
              {describeProducerDocument(data.document, data.documentType)}
            </p>
          }
          actions={
            <>
              <IconButton
                type="button"
                variant="secondary"
                aria-label="Editar"
                onClick={() => {
                  void navigate(`/producers/${data.id}/edit`);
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

      <ProducerFarmsSection producerId={data.id} />

      <ConfirmDialog
        open={confirmOpen}
        title="Excluir produtor"
        description={
          deleteError === null
            ? `Tem certeza que deseja excluir ${data.name}? Fazendas, safras e associações de culturas vinculadas a este produtor serão removidas.`
            : `Tem certeza que deseja excluir ${data.name}? Fazendas, safras e associações de culturas vinculadas a este produtor serão removidas. Erro: ${deleteError}`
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
              await deleteProducer(data.id).unwrap();
              const state: ProducerLocationState = {
                flash: {
                  kind: 'deleted',
                  message: 'Produtor excluído com sucesso.'
                }
              };
              setConfirmOpen(false);
              void navigate('/producers', { state });
            } catch (deleteFailure) {
              const mapped = mapProducerApiError(deleteFailure);
              setDeleteError(mapped.message);
            }
          })();
        }}
      />
    </section>
  );
}

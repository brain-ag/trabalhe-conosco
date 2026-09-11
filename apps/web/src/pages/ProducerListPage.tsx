import { css, useTheme } from '@emotion/react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/atoms/Button';
import { EmptyState } from '../components/molecules/EmptyState';
import { ErrorMessage } from '../components/molecules/ErrorMessage';
import { LoadingState } from '../components/molecules/LoadingState';
import { ProducerList } from '../features/producers/ProducerList';
import {
  readProducerFlash,
  SuccessFlash
} from '../features/producers/SuccessFlash';
import { useListProducersQuery } from '../features/producers/api';
import type { ProducerLocationState } from '../services/types';

export function ProducerListPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [page, setPage] = useState(1);
  const flash = readProducerFlash(location.state as ProducerLocationState | null);
  const { data, isLoading, isError, refetch, isFetching } = useListProducersQuery({
    page,
    pageSize: 20
  });

  return (
    <section
      aria-labelledby="producers-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[4]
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
        <h1
          id="producers-title"
          css={css({
            margin: 0,
            fontSize: theme.typography.h1.fontSize,
            fontWeight: theme.typography.h1.fontWeight,
            lineHeight: theme.typography.h1.lineHeight
          })}
        >
          Produtores
        </h1>
        <Button
          type="button"
          onClick={() => {
            void navigate('/producers/new');
          }}
        >
          Novo produtor
        </Button>
      </div>

      {flash !== null ? <SuccessFlash message={flash} /> : null}

      {isLoading ? <LoadingState message="Carregando produtores…" /> : null}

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
            title="Falha ao carregar"
            message="Não foi possível carregar os produtores."
          />
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : null}

      {!isLoading && !isError && data?.items.length === 0 ? (
        <EmptyState
          title="Nenhum produtor cadastrado"
          description="Cadastre o primeiro produtor para começar a gerenciar fazendas e safras."
          action={
            <Button
              type="button"
              onClick={() => {
                void navigate('/producers/new');
              }}
            >
              Novo produtor
            </Button>
          }
        />
      ) : null}

      {!isLoading && !isError && data !== undefined && data.items.length > 0 ? (
        <>
          {isFetching ? (
            <p
              role="status"
              css={css({
                margin: 0,
                color: theme.color.text.secondary,
                fontSize: theme.typography.small.fontSize
              })}
            >
              Atualizando…
            </p>
          ) : null}
          <ProducerList
            producers={data.items}
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPrevious={() => {
              setPage((current) => Math.max(1, current - 1));
            }}
            onNext={() => {
              setPage((current) => current + 1);
            }}
          />
        </>
      ) : null}

      {!isLoading && !isError && data === undefined ? (
        <ErrorMessage
          variant="section"
          message="Resposta inesperada ao carregar produtores."
        />
      ) : null}

      <p css={css({ margin: 0 })}>
        <Link to="/">Voltar ao painel</Link>
      </p>
    </section>
  );
}

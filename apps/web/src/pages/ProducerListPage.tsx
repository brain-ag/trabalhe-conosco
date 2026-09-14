import { css, useTheme } from '@emotion/react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../components/atoms/Button';
import { EmptyState } from '../components/molecules/EmptyState';
import { ErrorMessage } from '../components/molecules/ErrorMessage';
import { LoadingState } from '../components/molecules/LoadingState';
import { useGetDashboardQuery } from '../features/dashboard/api';
import {
  emptyProducerFilters,
  ProducerFilters,
  type ProducerFiltersValues
} from '../features/producers/ProducerFilters';
import { ProducerList } from '../features/producers/ProducerList';
import {
  readProducerFlash,
  SuccessFlash
} from '../features/producers/SuccessFlash';
import { useListProducersQuery } from '../features/producers/api';
import type { ProducerLocationState } from '../services/types';

function hasFilterValues(filters: ProducerFiltersValues): boolean {
  return (
    filters.name !== '' ||
    filters.document !== '' ||
    filters.farm !== '' ||
    filters.crop !== ''
  );
}

export function ProducerListPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ProducerFiltersValues>(
    emptyProducerFilters
  );
  const [isRefreshing, setIsRefreshing] = useState(true);
  const flash = readProducerFlash(location.state as ProducerLocationState | null);
  const { data, isLoading, isError, refetch, isFetching } = useListProducersQuery(
    {
      page,
      pageSize: 20,
      name: filters.name || undefined,
      document: filters.document || undefined,
      farm: filters.farm || undefined,
      crop: filters.crop || undefined
    },
    { refetchOnMountOrArgChange: true }
  );
  const {
    data: dashboard,
    isLoading: cropsLoading,
    isError: cropsError
  } = useGetDashboardQuery(undefined);

  useEffect(() => {
    let cancelled = false;
    setIsRefreshing(true);
    void refetch().finally(() => {
      if (!cancelled) {
        setIsRefreshing(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [location.key, refetch]);

  const cropOptions = useMemo(() => {
    const names = new Set(
      (dashboard?.crops ?? []).map((item) => item.crop.trim()).filter(Boolean)
    );
    if (filters.crop !== '') {
      names.add(filters.crop);
    }
    return [...names].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [dashboard?.crops, filters.crop]);

  const applyFilters = (next: ProducerFiltersValues) => {
    setPage(1);
    setFilters(next);
  };

  const clearFilters = () => {
    setPage(1);
    setFilters(emptyProducerFilters());
  };

  const filtersActive = hasFilterValues(filters);
  const emptyTitle = filtersActive
    ? 'Nenhum produtor encontrado'
    : 'Nenhum produtor cadastrado';
  const emptyDescription = filtersActive
    ? 'Ajuste ou limpe os filtros para ver outros resultados.'
    : 'Cadastre o primeiro produtor para começar a gerenciar fazendas e safras.';
  const showLoading = isLoading || isRefreshing;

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
              void navigate('/');
            }}
          >
            Voltar ao dashboard
          </Button>
          <Button
            type="button"
            onClick={() => {
              void navigate('/producers/new');
            }}
          >
            Novo produtor
          </Button>
        </div>
      </div>

      {flash !== null ? <SuccessFlash message={flash} /> : null}

      <ProducerFilters
        values={filters}
        cropOptions={cropOptions}
        cropsLoading={cropsLoading && !cropsError}
        onApply={applyFilters}
        onClear={clearFilters}
      />

      {showLoading ? <LoadingState message="Carregando produtores…" /> : null}

      {!showLoading && isError ? (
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

      {!showLoading && !isError && data?.items.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          action={
            filtersActive ? (
              <Button type="button" variant="secondary" onClick={clearFilters}>
                Limpar filtros
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  void navigate('/producers/new');
                }}
              >
                Novo produtor
              </Button>
            )
          }
        />
      ) : null}

      {!showLoading && !isError && data !== undefined && data.items.length > 0 ? (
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

      {!showLoading && !isError && data === undefined ? (
        <ErrorMessage
          variant="section"
          message="Resposta inesperada ao carregar produtores."
        />
      ) : null}
    </section>
  );
}

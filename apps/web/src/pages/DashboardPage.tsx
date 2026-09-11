import { css, useTheme } from '@emotion/react';
import { Button } from '../components/atoms/Button';
import { ErrorMessage } from '../components/molecules/ErrorMessage';
import { LoadingState } from '../components/molecules/LoadingState';
import { useGetDashboardQuery } from '../features/dashboard/api';
import {
  adaptCrops,
  adaptFarmsByState,
  adaptLandUse
} from '../features/dashboard/chart-adapters';
import { formatHectaresDisplay } from '../features/dashboard/format-hectares';
import { MetricCard } from '../features/dashboard/MetricCard';
import { PieChartPanel } from '../features/dashboard/PieChartPanel';

export function DashboardPage() {
  const theme = useTheme();
  const { data, isLoading, isError, isFetching, refetch } =
    useGetDashboardQuery(undefined);

  return (
    <section
      aria-labelledby="dashboard-title"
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
          id="dashboard-title"
          css={css({
            margin: 0,
            fontSize: theme.typography.h1.fontSize,
            fontWeight: theme.typography.h1.fontWeight,
            lineHeight: theme.typography.h1.lineHeight
          })}
        >
          Painel
        </h1>
      </div>

      {isLoading ? <LoadingState message="Carregando painel…" /> : null}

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
            message="Não foi possível carregar o painel."
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              void refetch();
            }}
          >
            Tentar novamente
          </Button>
        </div>
      ) : null}

      {!isLoading && !isError && data !== undefined ? (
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

          <div
            css={css({
              display: 'grid',
              gap: theme.space[4],
              gridTemplateColumns: 'minmax(0, 1fr)',
              '@media (min-width: 640px)': {
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))'
              }
            })}
          >
            <MetricCard
              label="Total de fazendas"
              value={String(data.totals.farms)}
            />
            <MetricCard
              label="Total de hectares"
              value={formatHectaresDisplay(data.totals.hectares)}
            />
          </div>

          <div
            css={css({
              display: 'grid',
              gap: theme.space[4],
              gridTemplateColumns: 'minmax(0, 1fr)',
              '@media (min-width: 1024px)': {
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))'
              }
            })}
          >
            <PieChartPanel
              title="Distribuição por estado"
              items={adaptFarmsByState(data.farmsByState)}
            />
            <PieChartPanel
              title="Distribuição por cultura"
              items={adaptCrops(data.crops)}
            />
            <PieChartPanel
              title="Uso do solo"
              items={adaptLandUse(data.landUse)}
            />
          </div>
        </>
      ) : null}
    </section>
  );
}

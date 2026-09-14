import { css, useTheme } from '@emotion/react';
import { useLocation } from 'react-router-dom';
import { Button } from '../components/atoms/Button';
import { Spinner } from '../components/atoms/Spinner';
import { ErrorMessage } from '../components/molecules/ErrorMessage';
import { useGetDashboardQuery } from '../features/dashboard/api';
import {
  adaptCrops,
  adaptFarmsByState,
  adaptLandUse
} from '../features/dashboard/chart-adapters';
import { formatHectaresDisplay } from '../features/dashboard/format-hectares';
import { MetricCard } from '../features/dashboard/MetricCard';
import { PieChartPanel } from '../features/dashboard/PieChartPanel';
import {
  readProducerFlash,
  SuccessFlash
} from '../features/producers/SuccessFlash';
import type { ProducerLocationState } from '../services/types';

export function DashboardPage() {
  const theme = useTheme();
  const location = useLocation();
  const flash = readProducerFlash(location.state as ProducerLocationState | null);
  const { data, isLoading, isError, isFetching, refetch } =
    useGetDashboardQuery(undefined);

  const viewportCenterCss = css({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space[4],
    width: '100%',
    minHeight: 'calc(100vh - 12rem)',
    textAlign: 'center'
  });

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
          Dashboard
        </h1>
      </div>

      {flash !== null ? <SuccessFlash message={flash} /> : null}

      {isLoading ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          css={viewportCenterCss}
        >
          <Spinner size="lg" />
          <p
            css={css({
              margin: 0,
              color: theme.color.text.secondary,
              fontSize: theme.typography.body.fontSize
            })}
          >
            Carregando dashboard…
          </p>
        </div>
      ) : null}

      {!isLoading && isError ? (
        <div css={viewportCenterCss}>
          <div
            css={css({
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: theme.space[4],
              maxWidth: '28rem',
              width: '100%'
            })}
          >
            <ErrorMessage
              variant="page"
              title="Falha ao carregar"
              message="Não foi possível carregar o dashboard. Verifique sua conexão e tente novamente."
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
              background={`linear-gradient(to right, #185839, #5fbd92)`}
              textColor="#ffffff"
            />
            <MetricCard
              label="Total de hectares"
              value={formatHectaresDisplay(data.totals.hectares)}
              background={`linear-gradient(to right, #185839, #5fbd92)`}
              textColor="#ffffff"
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
            <div
              css={css({
                '@media (min-width: 1024px)': {
                  gridColumn: '1 / -1'
                }
              })}
            >
              <PieChartPanel
                title="Uso do solo"
                items={adaptLandUse(data.landUse)}
              />
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}

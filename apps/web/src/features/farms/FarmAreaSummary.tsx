import { css, useTheme } from '@emotion/react';
import { formatHectaresDisplay } from '../dashboard/format-hectares';
import {
  computeAreaUsageSummary,
  type AreaUsageSummary
} from './decimal-area';

export interface FarmAreaSummaryProps {
  totalArea: string;
  agriculturalArea: string;
  vegetationArea: string;
}

function AreaStatCard({
  label,
  value,
  percent,
  emphasized
}: {
  label: string;
  value: string;
  percent?: string;
  emphasized?: boolean;
}) {
  const theme = useTheme();

  return (
    <div
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[1],
        padding: theme.space[4],
        borderRadius: theme.radius.lg,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.surface,
        boxShadow: theme.shadow.card,
        minWidth: 0
      })}
    >
      <span
        css={css({
          color: theme.color.text.secondary,
          fontSize: theme.typography.small.fontSize,
          fontWeight: 500
        })}
      >
        {label}
      </span>
      <span
        css={css({
          margin: 0,
          fontSize: emphasized
            ? theme.typography.h3.fontSize
            : theme.typography.body.fontSize,
          fontWeight: 700,
          lineHeight: theme.typography.h3.lineHeight,
          color: theme.color.text.primary,
          wordBreak: 'break-word'
        })}
      >
        {formatHectaresDisplay(value)}
      </span>
      {percent !== undefined ? (
        <span
          css={css({
            color: theme.color.text.secondary,
            fontSize: theme.typography.small.fontSize
          })}
        >
          {percent}%
        </span>
      ) : null}
    </div>
  );
}

function AreaUsageBar({
  summary,
  totalArea
}: {
  summary: AreaUsageSummary;
  totalArea: string;
}) {
  const theme = useTheme();
  const usedRatio = Number.parseFloat(
    summary.usedPercentDisplay.replace(',', '.')
  );
  const barWidth = Number.isFinite(usedRatio)
    ? Math.min(Math.max(usedRatio, 0), 100)
    : 0;

  return (
    <div
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3],
        padding: theme.space[4],
        borderRadius: theme.radius.lg,
        border: `1px solid ${
          summary.isExceeded ? theme.color.danger : theme.color.border.default
        }`,
        backgroundColor: theme.color.background.surface,
        boxShadow: theme.shadow.card
      })}
    >
      <div
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: theme.space[2]
        })}
      >
        <p
          css={css({
            margin: 0,
            fontWeight: 600,
            color: theme.color.text.primary
          })}
        >
          Uso registrado:{' '}
          <span>
            {formatHectaresDisplay(summary.usedArea).replace(/ ha$/, '')} /{' '}
            {formatHectaresDisplay(totalArea)}
          </span>
        </p>
        <p
          css={css({
            margin: 0,
            fontWeight: 700,
            color: summary.isExceeded
              ? theme.color.danger
              : theme.color.brand.primary
          })}
          aria-label={`Uso de ${summary.usedPercentDisplay} por cento da área total`}
        >
          {summary.usedPercentDisplay}%
          {summary.isExceeded ? ' (excede o total)' : ''}
        </p>
      </div>

      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={barWidth}
        aria-label="Uso da área da fazenda"
        css={css({
          width: '100%',
          height: '10px',
          borderRadius: theme.radius.pill,
          overflow: 'hidden',
          backgroundColor: theme.color.background.canvas
        })}
      >
        <div
          css={css({
            width: `${String(barWidth)}%`,
            height: '100%',
            borderRadius: theme.radius.pill,
            backgroundColor: summary.isExceeded
              ? theme.color.danger
              : theme.color.brand.primary,
            transition: 'width 160ms ease-out'
          })}
        />
      </div>
    </div>
  );
}

export function FarmAreaSummary({
  totalArea,
  agriculturalArea,
  vegetationArea
}: FarmAreaSummaryProps) {
  const theme = useTheme();
  const summary = computeAreaUsageSummary(
    totalArea,
    agriculturalArea,
    vegetationArea
  );

  const remainingPositive =
    summary !== null &&
    !summary.isExceeded &&
    summary.remainingArea !== '0';

  return (
    <section
      aria-labelledby="farm-areas-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3]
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
        Áreas
      </h2>

      <div
        css={css({
          display: 'grid',
          gap: theme.space[3],
          gridTemplateColumns: '1fr',
          '@media (min-width: 640px)': {
            gridTemplateColumns: remainingPositive
              ? 'repeat(2, minmax(0, 1fr))'
              : 'repeat(3, minmax(0, 1fr))'
          },
          '@media (min-width: 900px)': {
            gridTemplateColumns: remainingPositive
              ? 'repeat(4, minmax(0, 1fr))'
              : 'repeat(3, minmax(0, 1fr))'
          }
        })}
      >
        <AreaStatCard label="Área total" value={totalArea} emphasized />
        <AreaStatCard
          label="Agricultável"
          value={agriculturalArea}
          percent={summary?.agriculturalPercentDisplay}
        />
        <AreaStatCard
          label="Vegetação"
          value={vegetationArea}
          percent={summary?.vegetationPercentDisplay}
        />
        {summary !== null &&
        !summary.isExceeded &&
        summary.remainingArea !== '0' ? (
          <AreaStatCard
            label="Não classificado"
            value={summary.remainingArea}
            percent={summary.remainingPercentDisplay}
          />
        ) : null}
      </div>

      {summary !== null ? (
        <AreaUsageBar summary={summary} totalArea={totalArea} />
      ) : null}
    </section>
  );
}

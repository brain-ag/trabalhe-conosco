import { css, useTheme } from '@emotion/react';
import { useMemo, useState } from 'react';
import {
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  type PieSectorShapeProps
} from 'recharts';
import {
  IconButton,
  NumbersIcon,
  PercentIcon
} from '../../components/atoms/IconButton';
import type { DashboardChartItem } from './chart-adapters';

const CHART_COLORS = [
  '#185839',
  '#5fbd92',
  '#2F855A',
  '#B7791F',
  '#2563EB',
  '#805AD5'
] as const;

const CHART_ANIMATION_MS = 700;
const HOVER_OUTER_RADIUS_DELTA = 8;

type LegendDisplayMode = 'absolute' | 'percent';

export interface PieChartPanelProps {
  title: string;
  items: DashboardChartItem[];
  valueSuffix?: string;
}

function sectorFill(index: number | undefined): string {
  const safeIndex = typeof index === 'number' ? index : 0;
  return CHART_COLORS[safeIndex % CHART_COLORS.length] ?? CHART_COLORS[0];
}

function formatPercent(value: number, total: number): string {
  if (total <= 0) {
    return '0%';
  }

  const percent = (value / total) * 100;
  return `${percent.toLocaleString('pt-BR', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0
  })}%`;
}

export function PieChartPanel({
  title,
  items,
  valueSuffix = ''
}: PieChartPanelProps) {
  const theme = useTheme();
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);
  const [displayMode, setDisplayMode] = useState<LegendDisplayMode>('absolute');
  const titleId = `chart-title-${slugify(title)}`;
  const isEmpty = items.length === 0;

  const totalValue = useMemo(
    () => items.reduce((sum, item) => sum + item.value, 0),
    [items]
  );

  const renderSector = (props: PieSectorShapeProps) => {
    const highlighted = activeIndex === props.index;
    const outerRadius =
      highlighted && typeof props.outerRadius === 'number'
        ? props.outerRadius + HOVER_OUTER_RADIUS_DELTA
        : props.outerRadius;

    return (
      <Sector
        {...props}
        fill={sectorFill(props.index)}
        outerRadius={outerRadius}
      />
    );
  };

  const toggleDisplayMode = () => {
    setDisplayMode((current) =>
      current === 'absolute' ? 'percent' : 'absolute'
    );
  };

  const showingPercent = displayMode === 'percent';

  return (
    <section
      aria-labelledby={titleId}
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3],
        padding: theme.space[4],
        borderRadius: theme.radius.lg,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.surface,
        boxShadow: theme.shadow.card,
        minWidth: 0
      })}
    >
      <div
        css={css({
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.space[3]
        })}
      >
        <h2
          id={titleId}
          css={css({
            margin: 0,
            fontSize: theme.typography.h3.fontSize,
            fontWeight: theme.typography.h3.fontWeight,
            lineHeight: theme.typography.h3.lineHeight
          })}
        >
          {title}
        </h2>
        {!isEmpty ? (
          <IconButton
            type="button"
            variant="secondary"
            aria-label={
              showingPercent
                ? 'Mostrar valores absolutos'
                : 'Mostrar porcentagens'
            }
            aria-pressed={showingPercent}
            onClick={toggleDisplayMode}
          >
            {showingPercent ? <NumbersIcon /> : <PercentIcon />}
          </IconButton>
        ) : null}
      </div>

      {isEmpty ? (
        <p
          role="status"
          css={css({
            margin: 0,
            color: theme.color.text.secondary
          })}
        >
          Sem dados
        </p>
      ) : (
        <div
          css={css({
            display: 'grid',
            gap: theme.space[4],
            gridTemplateColumns: 'minmax(0, 1fr)',
            '@media (min-width: 640px)': {
              gridTemplateColumns: 'minmax(140px, 180px) minmax(0, 1fr)',
              alignItems: 'center'
            }
          })}
        >
          <div
            aria-hidden="true"
            css={css({
              width: '100%',
              height: '160px'
            })}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={items}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  isAnimationActive
                  animationBegin={80}
                  animationDuration={CHART_ANIMATION_MS}
                  animationEasing="ease-out"
                  shape={renderSector}
                  onMouseEnter={(_, index) => {
                    setActiveIndex(index);
                  }}
                  onMouseLeave={() => {
                    setActiveIndex(undefined);
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul
            css={css({
              margin: 0,
              padding: 0,
              listStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: theme.space[2]
            })}
          >
            {items.map((item, index) => {
              const colorIndex = index % CHART_COLORS.length;
              const isActive = activeIndex === index;
              const legendValue = showingPercent
                ? formatPercent(item.value, totalValue)
                : `${item.displayValue}${valueSuffix}`;

              return (
                <li
                  key={`${item.name}-${String(index)}`}
                  onMouseEnter={() => {
                    setActiveIndex(index);
                  }}
                  onMouseLeave={() => {
                    setActiveIndex(undefined);
                  }}
                  css={css({
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: theme.space[3],
                    fontSize: theme.typography.body.fontSize,
                    lineHeight: theme.typography.body.lineHeight,
                    borderRadius: theme.radius.sm,
                    padding: `${theme.space[1]} ${theme.space[2]}`,
                    margin: `0 -${theme.space[2]}`,
                    cursor: 'default',
                    backgroundColor: isActive
                      ? 'rgba(24, 88, 57, 0.06)'
                      : 'transparent',
                    transition: 'background-color 120ms ease-out'
                  })}
                >
                  <span
                    css={css({
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: theme.space[2],
                      minWidth: 0
                    })}
                  >
                    <span
                      aria-hidden="true"
                      css={css({
                        width: '10px',
                        height: '10px',
                        borderRadius: '2px',
                        flexShrink: 0,
                        backgroundColor: CHART_COLORS[colorIndex],
                        transform: isActive ? 'scale(1.15)' : 'scale(1)',
                        transition: 'transform 120ms ease-out'
                      })}
                    />
                    <span
                      css={css({
                        wordBreak: 'break-word',
                        fontWeight: isActive ? 600 : 400
                      })}
                    >
                      {item.name}
                    </span>
                  </span>
                  <span
                    css={css({
                      fontWeight: 600,
                      color: theme.color.text.primary,
                      whiteSpace: 'nowrap'
                    })}
                  >
                    {legendValue}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

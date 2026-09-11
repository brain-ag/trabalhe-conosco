import { css, useTheme } from '@emotion/react';
import {
  Pie,
  PieChart,
  ResponsiveContainer,
  Sector,
  type PieSectorShapeProps
} from 'recharts';
import type { DashboardChartItem } from './chart-adapters';

const CHART_COLORS = ['#2F6F4E', '#B7791F', '#2563EB', '#805AD5', '#C53030', '#2F855A'];

export interface PieChartPanelProps {
  title: string;
  items: DashboardChartItem[];
  valueSuffix?: string;
}

function ColoredPieSector(props: PieSectorShapeProps) {
  const colorIndex = props.index % CHART_COLORS.length;
  return <Sector {...props} fill={CHART_COLORS[colorIndex]} />;
}

export function PieChartPanel({
  title,
  items,
  valueSuffix = ''
}: PieChartPanelProps) {
  const theme = useTheme();
  const titleId = `chart-title-${slugify(title)}`;
  const isEmpty = items.length === 0;

  return (
    <section
      aria-labelledby={titleId}
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3],
        padding: theme.space[4],
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.surface,
        minWidth: 0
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
                  isAnimationActive={false}
                  shape={ColoredPieSector}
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
              return (
                <li
                  key={`${item.name}-${String(index)}`}
                  css={css({
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: theme.space[3],
                    fontSize: theme.typography.body.fontSize,
                    lineHeight: theme.typography.body.lineHeight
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
                        backgroundColor: CHART_COLORS[colorIndex]
                      })}
                    />
                    <span css={css({ wordBreak: 'break-word' })}>{item.name}</span>
                  </span>
                  <span
                    css={css({
                      fontWeight: 600,
                      color: theme.color.text.primary,
                      whiteSpace: 'nowrap'
                    })}
                  >
                    {item.displayValue}
                    {valueSuffix}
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

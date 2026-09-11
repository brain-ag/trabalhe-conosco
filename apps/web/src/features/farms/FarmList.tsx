import { css, useTheme } from '@emotion/react';
import { Link } from 'react-router-dom';
import type { FarmResponse } from '../../services/types';

export interface FarmListProps {
  farms: FarmResponse[];
}

export function FarmList({ farms }: FarmListProps) {
  const theme = useTheme();

  return (
    <ul
      aria-label="Lista de fazendas"
      css={css({
        listStyle: 'none',
        margin: 0,
        padding: 0,
        display: 'grid',
        gap: theme.space[3],
        gridTemplateColumns: '1fr',
        '@media (min-width: 768px)': {
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))'
        }
      })}
    >
      {farms.map((farm) => (
        <li
          key={farm.id}
          css={css({
            display: 'flex',
            flexDirection: 'column',
            gap: theme.space[3],
            padding: theme.space[4],
            borderRadius: theme.radius.md,
            border: `1px solid ${theme.color.border.default}`,
            backgroundColor: theme.color.background.surface
          })}
        >
          <div>
            <h3
              css={css({
                margin: 0,
                fontSize: theme.typography.h3.fontSize,
                fontWeight: theme.typography.h3.fontWeight,
                lineHeight: theme.typography.h3.lineHeight
              })}
            >
              {farm.name}
            </h3>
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
                color: theme.color.text.secondary,
                fontSize: theme.typography.small.fontSize
              })}
            >
              Área total: {farm.totalArea} ha
            </p>
          </div>
          <Link
            to={`/farms/${farm.id}`}
            css={css({
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '44px',
              padding: `${theme.space[2]} ${theme.space[4]}`,
              borderRadius: theme.radius.sm,
              border: `1px solid ${theme.color.border.default}`,
              backgroundColor: theme.color.background.canvas,
              color: theme.color.text.primary,
              fontWeight: 600,
              textDecoration: 'none',
              '&:hover': {
                filter: 'brightness(0.97)'
              }
            })}
          >
            Abrir
          </Link>
        </li>
      ))}
    </ul>
  );
}

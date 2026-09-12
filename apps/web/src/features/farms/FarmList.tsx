import { css, useTheme } from '@emotion/react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '../../components/atoms/IconButton';
import type { FarmResponse } from '../../services/types';

export interface FarmListProps {
  farms: FarmResponse[];
}

export function FarmList({ farms }: FarmListProps) {
  const theme = useTheme();

  const cropTagCss = css({
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    maxWidth: '100%',
    minHeight: '28px',
    padding: `0 ${theme.space[2]}`,
    borderRadius: theme.radius.pill,
    border: `1px solid ${theme.color.border.default}`,
    backgroundColor: theme.color.background.canvas,
    color: theme.color.text.primary,
    fontSize: theme.typography.small.fontSize,
    lineHeight: theme.typography.small.lineHeight,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  });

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
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: theme.space[3],
            padding: theme.space[4],
            borderRadius: theme.radius.lg,
            border: `1px solid ${theme.color.border.default}`,
            backgroundColor: theme.color.background.surface,
            boxShadow: theme.shadow.card
          })}
        >
          <div css={css({ minWidth: 0, flex: 1 })}>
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
            {farm.crops.length > 0 ? (
              <div
                css={css({
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: theme.space[1],
                  marginTop: theme.space[2]
                })}
                aria-label="Culturas"
                title={farm.crops.join(', ')}
              >
                {farm.crops.map((crop) => (
                  <span key={crop} css={cropTagCss}>
                    {crop}
                  </span>
                ))}
              </div>
            ) : (
              <p
                css={css({
                  margin: `${theme.space[2]} 0 0`,
                  color: theme.color.text.secondary,
                  fontSize: theme.typography.small.fontSize
                })}
              >
                Sem culturas
              </p>
            )}
          </div>
          <Link
            to={`/farms/${farm.id}`}
            aria-label="Abrir"
            css={css({
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '44px',
              height: '44px',
              flexShrink: 0,
              borderRadius: theme.radius.pill,
              border: `1px solid ${theme.color.border.default}`,
              backgroundColor: theme.color.background.surface,
              color: theme.color.brand.primary,
              textDecoration: 'none',
              '&:hover': {
                borderColor: theme.color.brand.accent,
                color: theme.color.brand.accent,
                filter: 'brightness(0.97)'
              },
              '& svg': {
                display: 'block',
                width: '20px',
                height: '20px'
              }
            })}
          >
            <ArrowRightIcon />
          </Link>
        </li>
      ))}
    </ul>
  );
}

import { css, useTheme } from '@emotion/react';
import type { ReactNode } from 'react';

export interface DetailHeroHeaderProps {
  title: string;
  titleId: string;
  initials: string;
  meta: ReactNode;
  actions: ReactNode;
}

export function DetailHeroHeader({
  title,
  titleId,
  initials,
  meta,
  actions
}: DetailHeroHeaderProps) {
  const theme = useTheme();
  const avatarSize = 72;

  return (
    <header
      css={css({
        borderRadius: theme.radius.lg,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.surface,
        boxShadow: theme.shadow.card,
        overflow: 'hidden'
      })}
    >
      <div
        css={css({
          display: 'flex',
          alignItems: 'flex-end',
          minHeight: '96px',
          padding: `${theme.space[6]} ${theme.space[4]} ${theme.space[4]}`,
          background: `linear-gradient(135deg, ${theme.color.brand.primary} 0%, ${theme.color.brand.accent} 100%)`
        })}
      >
        <h1
          id={titleId}
          css={css({
            margin: 0,
            marginLeft: `calc(${String(avatarSize)}px + ${theme.space[3]})`,
            fontSize: theme.typography.h1.fontSize,
            fontWeight: theme.typography.h1.fontWeight,
            lineHeight: theme.typography.h1.lineHeight,
            color: theme.color.background.surface,
            textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)'
          })}
        >
          {title}
        </h1>
      </div>

      <div
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.space[4],
          padding: `${theme.space[3]} ${theme.space[4]} ${theme.space[4]}`
        })}
      >
        <div
          css={css({
            display: 'flex',
            alignItems: 'center',
            gap: theme.space[3],
            minWidth: 0,
            flex: 1
          })}
        >
          <div
            aria-hidden="true"
            css={css({
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: `${String(avatarSize)}px`,
              height: `${String(avatarSize)}px`,
              marginTop: `-${String(avatarSize / 2)}px`,
              borderRadius: theme.radius.pill,
              border: `4px solid ${theme.color.background.surface}`,
              backgroundColor: theme.color.brand.primary,
              color: theme.color.background.surface,
              fontSize: theme.typography.h2.fontSize,
              fontWeight: 700,
              flexShrink: 0,
              boxShadow: theme.shadow.card
            })}
          >
            {initials}
          </div>
          <div
            css={css({
              minWidth: 0,
              color: theme.color.text.secondary,
              display: 'flex',
              flexDirection: 'column',
              gap: theme.space[1]
            })}
          >
            {meta}
          </div>
        </div>

        <div
          css={css({
            display: 'flex',
            flexWrap: 'wrap',
            gap: theme.space[2]
          })}
        >
          {actions}
        </div>
      </div>
    </header>
  );
}

export function entityInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) {
    return '?';
  }

  const firstPart = parts[0] ?? '';
  if (parts.length === 1) {
    return firstPart.slice(0, 2).toUpperCase();
  }

  const lastPart = parts[parts.length - 1] ?? '';
  const first = firstPart.charAt(0);
  const last = lastPart.charAt(0);
  return `${first}${last}`.toUpperCase();
}

import { css, useTheme } from '@emotion/react';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  const theme = useTheme();

  return (
    <div
      role="status"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3],
        alignItems: 'flex-start',
        padding: theme.space[6],
        borderRadius: theme.radius.md,
        border: `1px dashed ${theme.color.border.default}`,
        backgroundColor: theme.color.background.surface
      })}
    >
      <h2
        css={css({
          margin: 0,
          fontSize: theme.typography.h3.fontSize,
          fontWeight: theme.typography.h3.fontWeight,
          lineHeight: theme.typography.h3.lineHeight
        })}
      >
        {title}
      </h2>
      {description !== undefined && description.length > 0 ? (
        <p
          css={css({
            margin: 0,
            color: theme.color.text.secondary
          })}
        >
          {description}
        </p>
      ) : null}
      {action ?? null}
    </div>
  );
}

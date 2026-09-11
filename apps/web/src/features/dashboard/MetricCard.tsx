import { css, useTheme } from '@emotion/react';

export interface MetricCardProps {
  label: string;
  value: string;
}

export function MetricCard({ label, value }: MetricCardProps) {
  const theme = useTheme();

  return (
    <article
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[2],
        padding: theme.space[4],
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.surface
      })}
    >
      <h2
        css={css({
          margin: 0,
          fontSize: theme.typography.small.fontSize,
          fontWeight: 600,
          lineHeight: theme.typography.small.lineHeight,
          color: theme.color.text.secondary
        })}
      >
        {label}
      </h2>
      <p
        css={css({
          margin: 0,
          fontSize: theme.typography.h1.fontSize,
          fontWeight: theme.typography.h1.fontWeight,
          lineHeight: theme.typography.h1.lineHeight,
          color: theme.color.text.primary
        })}
      >
        {value}
      </p>
    </article>
  );
}

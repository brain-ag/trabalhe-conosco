import { css, useTheme } from '@emotion/react';

export interface MetricCardProps {
  label: string;
  value: string;
  background?: string;
  textColor?: string;
}

export function MetricCard({
  label,
  value,
  background,
  textColor
}: MetricCardProps) {
  const theme = useTheme();
  const resolvedText = textColor ?? theme.color.text.primary;
  const resolvedLabel = textColor ?? theme.color.text.secondary;

  return (
    <article
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[2],
        padding: theme.space[4],
        borderRadius: theme.radius.lg,
        border: `1px solid ${theme.color.border.default}`,
        background: background ?? theme.color.background.surface,
        boxShadow: theme.shadow.card
      })}
    >
      <h2
        css={css({
          margin: 0,
          fontSize: theme.typography.small.fontSize,
          fontWeight: 600,
          lineHeight: theme.typography.small.lineHeight,
          color: resolvedLabel,
          opacity: textColor !== undefined ? 0.9 : 1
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
          color: resolvedText
        })}
      >
        {value}
      </p>
    </article>
  );
}

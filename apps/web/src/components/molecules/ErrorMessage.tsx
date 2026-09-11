import { css, useTheme } from '@emotion/react';

export type ErrorMessageVariant = 'inline' | 'section' | 'page';

export interface ErrorMessageProps {
  message: string;
  variant?: ErrorMessageVariant;
  title?: string;
}

export function ErrorMessage({
  message,
  variant = 'inline',
  title = 'Erro'
}: ErrorMessageProps) {
  const theme = useTheme();

  if (variant === 'inline') {
    return (
      <p
        role="alert"
        css={css({
          margin: 0,
          color: theme.color.danger,
          fontSize: theme.typography.small.fontSize,
          lineHeight: theme.typography.small.lineHeight
        })}
      >
        {message}
      </p>
    );
  }

  return (
    <div
      role="alert"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[2],
        padding: variant === 'page' ? theme.space[6] : theme.space[4],
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.color.danger}`,
        backgroundColor: theme.color.background.surface
      })}
    >
      <h2
        css={css({
          margin: 0,
          color: theme.color.danger,
          fontSize:
            variant === 'page'
              ? theme.typography.h2.fontSize
              : theme.typography.h3.fontSize,
          fontWeight:
            variant === 'page'
              ? theme.typography.h2.fontWeight
              : theme.typography.h3.fontWeight,
          lineHeight:
            variant === 'page'
              ? theme.typography.h2.lineHeight
              : theme.typography.h3.lineHeight
        })}
      >
        {title}
      </h2>
      <p
        css={css({
          margin: 0,
          color: theme.color.text.primary
        })}
      >
        {message}
      </p>
    </div>
  );
}

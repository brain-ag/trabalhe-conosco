import { css, useTheme } from '@emotion/react';
import { Spinner } from '../atoms/Spinner';

export interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Carregando…' }: LoadingStateProps) {
  const theme = useTheme();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      css={css({
        display: 'flex',
        alignItems: 'center',
        gap: theme.space[3],
        padding: theme.space[4],
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.color.border.default}`,
        backgroundColor: theme.color.background.surface,
        color: theme.color.text.secondary
      })}
    >
      <Spinner />
      <p css={css({ margin: 0 })}>{message}</p>
    </div>
  );
}

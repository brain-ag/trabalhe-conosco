import { css, useTheme } from '@emotion/react';
import type { ProducerLocationState } from '../../services/types';

export interface SuccessFlashProps {
  message: string;
}

export function SuccessFlash({ message }: SuccessFlashProps) {
  const theme = useTheme();

  return (
    <p
      role="status"
      css={css({
        margin: 0,
        padding: theme.space[3],
        borderRadius: theme.radius.md,
        border: `1px solid ${theme.color.success}`,
        backgroundColor: theme.color.background.surface,
        color: theme.color.success,
        fontWeight: 600
      })}
    >
      {message}
    </p>
  );
}

export function readProducerFlash(
  state: ProducerLocationState | null | undefined
): string | null {
  return state?.flash?.message ?? null;
}

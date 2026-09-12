import { css, keyframes, useTheme } from '@emotion/react';

const spin = keyframes({
  from: { transform: 'rotate(0deg)' },
  to: { transform: 'rotate(360deg)' }
});

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
}

export function Spinner({ size = 'md' }: SpinnerProps) {
  const theme = useTheme();
  const dimension =
    size === 'sm' ? '0.875rem' : size === 'lg' ? '3rem' : '1.5rem';
  const borderWidth = size === 'sm' ? '1.5px' : size === 'lg' ? '3px' : '2px';

  return (
    <span
      aria-hidden="true"
      css={css({
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: dimension,
        height: dimension,
        borderRadius: '999px',
        border: `${borderWidth} solid ${theme.color.border.default}`,
        borderTopColor: theme.color.brand.primary,
        animation: `${spin} 0.8s linear infinite`,
        flexShrink: 0
      })}
    />
  );
}

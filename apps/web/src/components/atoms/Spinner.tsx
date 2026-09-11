import { css, keyframes, useTheme } from '@emotion/react';

const spin = keyframes({
  from: { transform: 'rotate(0deg)' },
  to: { transform: 'rotate(360deg)' }
});

export function Spinner() {
  const theme = useTheme();

  return (
    <span
      aria-hidden="true"
      css={css({
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '1.5rem',
        height: '1.5rem',
        borderRadius: '999px',
        border: `2px solid ${theme.color.border.default}`,
        borderTopColor: theme.color.brand.primary,
        animation: `${spin} 0.8s linear infinite`
      })}
    />
  );
}

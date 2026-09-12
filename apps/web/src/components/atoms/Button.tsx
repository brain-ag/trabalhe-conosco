import { css, useTheme } from '@emotion/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled === true || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      css={css({
        appearance: 'none',
        borderRadius: theme.radius.pill,
        border: `1px solid ${borderColor(theme, variant)}`,
        backgroundColor: backgroundColor(theme, variant),
        color: textColor(theme, variant),
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        fontFamily: theme.typography.fontFamily,
        fontSize: theme.typography.body.fontSize,
        fontWeight: 600,
        lineHeight: theme.typography.body.lineHeight,
        minHeight: '44px',
        opacity: isDisabled ? 0.6 : 1,
        padding: `${theme.space[2]} ${theme.space[4]}`,
        '&:hover:not(:disabled)': {
          filter: 'brightness(0.97)'
        }
      })}
      {...rest}
    >
      {loading ? 'Carregando…' : children}
    </button>
  );
}

function backgroundColor(
  theme: ReturnType<typeof useTheme>,
  variant: ButtonVariant
): string {
  switch (variant) {
    case 'secondary':
      return theme.color.background.surface;
    case 'ghost':
      return 'transparent';
    case 'danger':
      return theme.color.danger;
    case 'primary':
    default:
      return theme.color.brand.primary;
  }
}

function textColor(
  theme: ReturnType<typeof useTheme>,
  variant: ButtonVariant
): string {
  switch (variant) {
    case 'secondary':
    case 'ghost':
      return theme.color.text.primary;
    case 'danger':
    case 'primary':
    default:
      return theme.color.background.surface;
  }
}

function borderColor(
  theme: ReturnType<typeof useTheme>,
  variant: ButtonVariant
): string {
  switch (variant) {
    case 'secondary':
      return theme.color.border.default;
    case 'ghost':
      return 'transparent';
    case 'danger':
      return theme.color.danger;
    case 'primary':
    default:
      return theme.color.brand.primary;
  }
}

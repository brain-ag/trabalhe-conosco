import { css, useTheme } from '@emotion/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { ButtonVariant } from './Button';

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  'aria-label': string;
  children: ReactNode;
}

export function IconButton({
  variant = 'secondary',
  disabled,
  children,
  type = 'button',
  ...rest
}: IconButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled === true;

  return (
    <button
      type={type}
      disabled={isDisabled}
      css={css({
        appearance: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '44px',
        height: '44px',
        padding: 0,
        borderRadius: theme.radius.pill,
        border: `1px solid ${borderColor(theme, variant)}`,
        backgroundColor: backgroundColor(theme, variant),
        color: textColor(theme, variant),
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        opacity: isDisabled ? 0.6 : 1,
        flexShrink: 0,
        '&:hover:not(:disabled)': {
          filter: 'brightness(0.97)'
        },
        '& svg': {
          display: 'block',
          width: '20px',
          height: '20px'
        }
      })}
      {...rest}
    >
      {children}
    </button>
  );
}

export function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 20h4.5L19.5 9a1.5 1.5 0 0 0 0-2.12L17.12 4.5a1.5 1.5 0 0 0-2.12 0L4 15.5V20Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 6.5 17.5 10.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DeleteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 7h14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M7.5 7v12A1.5 1.5 0 0 0 9 20.5h6a1.5 1.5 0 0 0 1.5-1.5V7"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M10 11v5M14 11v5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12h14"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ViewIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="2.75"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function PercentIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M18.5 5.5 5.5 18.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <circle
        cx="7.5"
        cy="7.5"
        r="2.25"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <circle
        cx="16.5"
        cy="16.5"
        r="2.25"
        stroke="currentColor"
        strokeWidth="1.75"
      />
    </svg>
  );
}

export function NumbersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M8 5v14M5.5 8.5H10M5.5 15.5H10"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M14 19V9.5A2.5 2.5 0 0 1 16.5 7H19"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 13h4.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FilterIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 6h16l-6.2 7.2V18l-3.6 2v-6.8L4 6Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClearFiltersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 5h12l-4.5 5.4V16l-3 1.7v-7.3L4 5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 12.5 20 17M20 12.5 15.5 17"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MoreVerticalIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="5" r="1.75" fill="currentColor" />
      <circle cx="12" cy="12" r="1.75" fill="currentColor" />
      <circle cx="12" cy="19" r="1.75" fill="currentColor" />
    </svg>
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

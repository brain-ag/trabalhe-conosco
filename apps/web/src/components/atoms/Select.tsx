import { css, useTheme } from '@emotion/react';
import type { SelectHTMLAttributes } from 'react';
import { forwardRef } from 'react';

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select({ disabled, children, ...rest }, ref) {
    const theme = useTheme();

    return (
      <select
        ref={ref}
        disabled={disabled}
        css={css({
          width: '100%',
          minHeight: '44px',
          borderRadius: theme.radius.sm,
          border: `1px solid ${theme.color.border.default}`,
          backgroundColor: theme.color.background.surface,
          color: theme.color.text.primary,
          fontFamily: theme.typography.fontFamily,
          fontSize: theme.typography.body.fontSize,
          lineHeight: theme.typography.body.lineHeight,
          padding: `${theme.space[2]} ${theme.space[3]}`,
          '&:disabled': {
            opacity: 0.6,
            cursor: 'not-allowed'
          },
          '&[aria-invalid="true"]': {
            borderColor: theme.color.danger
          }
        })}
        {...rest}
      >
        {children}
      </select>
    );
  }
);

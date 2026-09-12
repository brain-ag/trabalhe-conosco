import { css, useTheme } from '@emotion/react';
import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  type ReactElement,
  type ReactNode
} from 'react';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  helperText?: ReactNode;
  errorMessage?: string;
  children: ReactNode;
}

interface FieldControlProps {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  'aria-required'?: boolean;
}

export function FormField({
  label,
  htmlFor,
  required = false,
  helperText,
  errorMessage,
  children
}: FormFieldProps) {
  const theme = useTheme();
  const generatedId = useId();
  const fieldId = htmlFor ?? generatedId;
  const helperId = `${fieldId}-helper`;
  const errorId = `${fieldId}-error`;
  const hasHelper = helperText !== undefined && helperText !== null && helperText !== '';
  const hasError = errorMessage !== undefined && errorMessage.length > 0;
  const describedBy = [hasHelper ? helperId : null, hasError ? errorId : null]
    .filter((value): value is string => value !== null)
    .join(' ');

  const control = Children.map(children, (child) => {
    if (!isValidElement(child)) {
      return child;
    }

    const element = child as ReactElement<FieldControlProps>;
    return cloneElement(element, {
      id: element.props.id ?? fieldId,
      'aria-describedby':
        describedBy.length > 0
          ? describedBy
          : element.props['aria-describedby'],
      'aria-invalid': hasError ? true : element.props['aria-invalid'],
      'aria-required': required ? true : element.props['aria-required']
    });
  });

  return (
    <div
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[2]
      })}
    >
      <label
        htmlFor={fieldId}
        css={css({
          fontSize: theme.typography.small.fontSize,
          fontWeight: 600,
          lineHeight: theme.typography.small.lineHeight,
          color: theme.color.text.primary
        })}
      >
        {label}
        {required ? ' *' : null}
      </label>
      {control}
      {hasHelper ? (
        <p
          id={helperId}
          css={css({
            margin: 0,
            color: theme.color.text.secondary,
            fontSize: theme.typography.small.fontSize,
            lineHeight: theme.typography.small.lineHeight
          })}
        >
          {helperText}
        </p>
      ) : null}
      {hasError ? (
        <p
          id={errorId}
          role="alert"
          css={css({
            margin: 0,
            color: theme.color.danger,
            fontSize: theme.typography.small.fontSize,
            lineHeight: theme.typography.small.lineHeight
          })}
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

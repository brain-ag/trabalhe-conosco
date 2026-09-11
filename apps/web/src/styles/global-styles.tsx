import { css, Global, useTheme } from '@emotion/react';

export function GlobalStyles() {
  const theme = useTheme();

  return (
    <Global
      styles={css({
        '*, *::before, *::after': {
          boxSizing: 'border-box'
        },
        html: {
          height: '100%'
        },
        body: {
          margin: 0,
          minHeight: '100%',
          backgroundColor: theme.color.background.canvas,
          color: theme.color.text.primary,
          fontFamily: theme.typography.fontFamily,
          fontSize: theme.typography.body.fontSize,
          fontWeight: theme.typography.body.fontWeight,
          lineHeight: theme.typography.body.lineHeight
        },
        '#root': {
          minHeight: '100%'
        },
        'a:focus-visible, button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible, [tabindex]:focus-visible':
          {
            outline: `2px solid ${theme.color.focus}`,
            outlineOffset: '2px'
          }
      })}
    />
  );
}

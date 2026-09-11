import { css, useTheme } from '@emotion/react';

export function ProducerListPage() {
  const theme = useTheme();

  return (
    <section
      aria-labelledby="producers-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[4]
      })}
    >
      <h1
        id="producers-title"
        css={css({
          margin: 0,
          fontSize: theme.typography.h1.fontSize,
          fontWeight: theme.typography.h1.fontWeight,
          lineHeight: theme.typography.h1.lineHeight
        })}
      >
        Produtores
      </h1>
    </section>
  );
}

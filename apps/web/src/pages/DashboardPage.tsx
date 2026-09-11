import { css, useTheme } from '@emotion/react';

export function DashboardPage() {
  const theme = useTheme();

  return (
    <section
      aria-labelledby="dashboard-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[4]
      })}
    >
      <h1
        id="dashboard-title"
        css={css({
          margin: 0,
          fontSize: theme.typography.h1.fontSize,
          fontWeight: theme.typography.h1.fontWeight,
          lineHeight: theme.typography.h1.lineHeight
        })}
      >
        Painel
      </h1>
    </section>
  );
}

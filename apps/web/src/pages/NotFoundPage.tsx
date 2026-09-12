import { css, useTheme } from '@emotion/react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  const theme = useTheme();

  return (
    <section
      aria-labelledby="not-found-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[4]
      })}
    >
      <h1
        id="not-found-title"
        css={css({
          margin: 0,
          fontSize: theme.typography.h1.fontSize,
          fontWeight: theme.typography.h1.fontWeight,
          lineHeight: theme.typography.h1.lineHeight
        })}
      >
        Página não encontrada
      </h1>
      <p
        css={css({
          margin: 0,
          color: theme.color.text.secondary
        })}
      >
        A rota solicitada não existe.
      </p>
      <Link to="/">Voltar ao dashboard</Link>
    </section>
  );
}

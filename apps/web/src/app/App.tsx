import { css } from '@emotion/react';

const pageStyle = css({
  alignItems: 'center',
  display: 'flex',
  minHeight: '100vh',
  justifyContent: 'center',
  margin: 0,
  padding: '2rem'
});

const panelStyle = css({
  maxWidth: '40rem'
});

export function App() {
  return (
    <main css={pageStyle}>
      <section css={panelStyle} aria-labelledby="app-title">
        <h1 id="app-title">Brain Agriculture</h1>
        <p>Fullstack foundation is ready for the next implementation story.</p>
      </section>
    </main>
  );
}

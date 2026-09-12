import { css, useTheme } from '@emotion/react';
import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import logoUrl from '../../assets/logo-mark.png';

interface AppLayoutProps {
  children?: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const theme = useTheme();

  return (
    <div
      css={css({
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: theme.color.background.canvas,
        color: theme.color.text.primary
      })}
    >
      <header
        css={css({
          backgroundColor: theme.color.background.surface,
          borderBottom: `1px solid ${theme.color.border.default}`,
          padding: `${theme.space[3]} ${theme.space[6]}`
        })}
      >
        <div
          css={css({
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: theme.space[4],
            flexWrap: 'wrap',
            maxWidth: '72rem',
            margin: '0 auto'
          })}
        >
          <NavLink
            to="/"
            aria-label="Brain Agriculture"
            css={css({
              display: 'inline-flex',
              alignItems: 'center',
              textDecoration: 'none',
              lineHeight: 0
            })}
          >
            <img
              src={logoUrl}
              alt="Brain Agriculture"
              css={css({
                display: 'block',
                height: '64px',
                width: 'auto',
                objectFit: 'contain',
                marginLeft: '2rem',
              })}
            />
          </NavLink>
          <nav aria-label="Principal">
            <ul
              css={css({
                display: 'flex',
                gap: theme.space[4],
                listStyle: 'none',
                margin: 0,
                padding: 0
              })}
            >
              <li>
                <NavLink to="/" end css={linkCss(theme)}>
                  {({ isActive }) => (
                    <span css={linkLabelCss(theme, isActive)}>Dashboard</span>
                  )}
                </NavLink>
              </li>
              <li>
                <NavLink to="/producers" css={linkCss(theme)}>
                  {({ isActive }) => (
                    <span css={linkLabelCss(theme, isActive)}>Produtores</span>
                  )}
                </NavLink>
              </li>
            </ul>
          </nav>
        </div>
      </header>
      <main
        css={css({
          flex: 1,
          width: '100%',
          maxWidth: '72rem',
          margin: '0 auto',
          padding: theme.space[6]
        })}
      >
        {children ?? <Outlet />}
      </main>
    </div>
  );
}

function linkCss(theme: ReturnType<typeof useTheme>) {
  return css({
    textDecoration: 'none',
    padding: `${theme.space[2]} ${theme.space[1]}`,
    display: 'inline-block'
  });
}

function linkLabelCss(theme: ReturnType<typeof useTheme>, isActive: boolean) {
  return css({
    color: isActive ? theme.color.brand.primary : theme.color.text.secondary,
    fontWeight: isActive ? 600 : 400,
    borderBottom: isActive
      ? `2px solid ${theme.color.brand.primary}`
      : '2px solid transparent',
    paddingBottom: theme.space[1]
  });
}

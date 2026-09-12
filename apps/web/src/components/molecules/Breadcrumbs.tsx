import { css, useTheme } from '@emotion/react';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  const theme = useTheme();

  if (items.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="Trilha de navegação"
      css={css({
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: theme.space[1],
        fontSize: theme.typography.small.fontSize,
        lineHeight: theme.typography.small.lineHeight
      })}
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <Fragment key={`${item.label}-${String(index)}`}>
            {index > 0 ? (
              <span
                aria-hidden="true"
                css={css({
                  color: theme.color.text.secondary,
                  userSelect: 'none'
                })}
              >
                /
              </span>
            ) : null}
            {item.to !== undefined && !isLast ? (
              <Link
                to={item.to}
                css={css({
                  color: theme.color.brand.primary,
                  fontWeight: 600,
                  textDecoration: 'none',
                  '&:hover': {
                    textDecoration: 'underline',
                    color: theme.color.brand.accent
                  }
                })}
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                css={css({
                  color: theme.color.text.secondary,
                  fontWeight: isLast ? 600 : 400
                })}
              >
                {item.label}
              </span>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}

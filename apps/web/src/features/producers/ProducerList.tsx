import { css, useTheme } from '@emotion/react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/atoms/Button';
import type { ProducerResponse } from '../../services/types';
import { describeProducerDocument } from './document';

export interface ProducerListProps {
  producers: ProducerResponse[];
  page: number;
  totalPages: number;
  onPrevious: () => void;
  onNext: () => void;
}

export function ProducerList({
  producers,
  page,
  totalPages,
  onPrevious,
  onNext
}: ProducerListProps) {
  const theme = useTheme();
  const canGoPrevious = page > 1;
  const canGoNext = page < totalPages;

  const actionLinkStyle = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '44px',
    padding: `${theme.space[2]} ${theme.space[4]}`,
    borderRadius: theme.radius.sm,
    border: `1px solid ${theme.color.border.default}`,
    backgroundColor: theme.color.background.surface,
    color: theme.color.text.primary,
    fontWeight: 600,
    textDecoration: 'none',
    '&:hover': {
      filter: 'brightness(0.97)'
    }
  });

  return (
    <div
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[4]
      })}
    >
      <ul
        aria-label="Lista de produtores"
        css={css({
          listStyle: 'none',
          margin: 0,
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[3],
          '@media (min-width: 768px)': {
            gap: 0,
            border: `1px solid ${theme.color.border.default}`,
            borderRadius: theme.radius.md,
            overflow: 'hidden',
            backgroundColor: theme.color.background.surface
          }
        })}
      >
        <li
          aria-hidden="true"
          css={css({
            display: 'none',
            '@media (min-width: 768px)': {
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 2fr) auto',
              gap: theme.space[4],
              padding: `${theme.space[3]} ${theme.space[4]}`,
              backgroundColor: theme.color.background.canvas,
              borderBottom: `1px solid ${theme.color.border.default}`,
              fontSize: theme.typography.small.fontSize,
              fontWeight: 600,
              color: theme.color.text.secondary
            }
          })}
        >
          <span>Nome</span>
          <span>Documento</span>
          <span>Ações</span>
        </li>
        {producers.map((producer) => (
          <li
            key={producer.id}
            css={css({
              display: 'flex',
              flexDirection: 'column',
              gap: theme.space[3],
              padding: theme.space[4],
              borderRadius: theme.radius.md,
              border: `1px solid ${theme.color.border.default}`,
              backgroundColor: theme.color.background.surface,
              '@media (min-width: 768px)': {
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 2fr) auto',
                alignItems: 'center',
                gap: theme.space[4],
                borderRadius: 0,
                border: 'none',
                borderBottom: `1px solid ${theme.color.border.default}`
              }
            })}
          >
            <p
              css={css({
                margin: 0,
                fontWeight: 600
              })}
            >
              {producer.name}
            </p>
            <p
              css={css({
                margin: 0,
                color: theme.color.text.secondary
              })}
            >
              {describeProducerDocument(producer.document, producer.documentType)}
            </p>
            <div
              css={css({
                display: 'flex',
                flexWrap: 'wrap',
                gap: theme.space[2]
              })}
            >
              <Link to={`/producers/${producer.id}`} css={actionLinkStyle}>
                Ver
              </Link>
              <Link
                to={`/producers/${producer.id}/edit`}
                css={actionLinkStyle}
              >
                Editar
              </Link>
            </div>
          </li>
        ))}
      </ul>

      <nav
        aria-label="Paginação de produtores"
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.space[3]
        })}
      >
        <p
          css={css({
            margin: 0,
            color: theme.color.text.secondary,
            fontSize: theme.typography.small.fontSize
          })}
        >
          Página {page} de {Math.max(totalPages, 1)}
        </p>
        <div
          css={css({
            display: 'flex',
            gap: theme.space[2]
          })}
        >
          <Button
            type="button"
            variant="secondary"
            onClick={onPrevious}
            disabled={!canGoPrevious}
          >
            Anterior
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={onNext}
            disabled={!canGoNext}
          >
            Próxima
          </Button>
        </div>
      </nav>
    </div>
  );
}

import { css, useTheme } from '@emotion/react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/atoms/Button';
import { EditIcon, ViewIcon } from '../../components/atoms/IconButton';
import type { ProducerListItem } from '../../services/types';
import { describeProducerDocument } from './document';

const PREVIEW_LIMIT = 3;

export interface ProducerListProps {
  producers: ProducerListItem[];
  page: number;
  totalPages: number;
  onPrevious: () => void;
  onNext: () => void;
}

function takePreview(items: string[]): { visible: string[]; overflow: number } {
  if (items.length <= PREVIEW_LIMIT) {
    return { visible: items, overflow: 0 };
  }
  return {
    visible: items.slice(0, PREVIEW_LIMIT),
    overflow: items.length - PREVIEW_LIMIT
  };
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

  const desktopGrid = {
    display: 'grid' as const,
    gridTemplateColumns:
      'minmax(8rem, 1.4fr) minmax(8rem, 1fr) minmax(8rem, 1.2fr) minmax(8rem, 1.2fr) auto',
    alignItems: 'center' as const,
    gap: theme.space[4]
  };

  const actionIconLinkCss = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '44px',
    height: '44px',
    flexShrink: 0,
    borderRadius: theme.radius.pill,
    border: `1px solid ${theme.color.border.default}`,
    backgroundColor: theme.color.background.surface,
    color: theme.color.text.primary,
    textDecoration: 'none',
    '&:hover': {
      filter: 'brightness(0.97)'
    },
    '& svg': {
      display: 'block',
      width: '20px',
      height: '20px'
    }
  });

  const cellLabelCss = css({
    display: 'block',
    marginBottom: theme.space[1],
    fontSize: theme.typography.small.fontSize,
    fontWeight: 600,
    color: theme.color.text.secondary,
    '@media (min-width: 768px)': {
      display: 'none'
    }
  });

  const farmsCellCss = css({
    margin: 0,
    minWidth: 0,
    overflow: 'hidden',
    whiteSpace: 'nowrap',
    textOverflow: 'ellipsis',
    color: theme.color.text.secondary,
    fontSize: theme.typography.small.fontSize
  });

  const cropsRowCss = css({
    display: 'flex',
    flexWrap: 'nowrap',
    alignItems: 'center',
    gap: theme.space[1],
    minWidth: 0,
    overflow: 'hidden'
  });

  const cropTagCss = css({
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    maxWidth: '100%',
    minHeight: '28px',
    padding: `0 ${theme.space[2]}`,
    borderRadius: theme.radius.pill,
    border: `1px solid ${theme.color.border.default}`,
    backgroundColor: theme.color.background.canvas,
    color: theme.color.text.primary,
    fontSize: theme.typography.small.fontSize,
    lineHeight: theme.typography.small.lineHeight,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  });

  const ellipsisTagCss = css({
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    minHeight: '28px',
    padding: `0 ${theme.space[2]}`,
    borderRadius: theme.radius.pill,
    border: `1px solid ${theme.color.border.default}`,
    backgroundColor: theme.color.background.canvas,
    color: theme.color.text.secondary,
    fontSize: theme.typography.small.fontSize,
    fontWeight: 600,
    whiteSpace: 'nowrap'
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
            borderRadius: theme.radius.lg,
            overflow: 'hidden',
            backgroundColor: theme.color.background.surface,
            boxShadow: theme.shadow.card
          }
        })}
      >
        <li
          aria-hidden="true"
          css={css({
            display: 'none',
            '@media (min-width: 768px)': {
              ...desktopGrid,
              padding: `${theme.space[3]} ${theme.space[4]}`,
              backgroundColor: theme.color.background.canvas,
              borderBottom: `1px solid ${theme.color.border.default}`,
              fontSize: theme.typography.small.fontSize,
              fontWeight: 600,
              color: theme.color.text.secondary,
              textAlign: 'left'
            }
          })}
        >
          <span>Nome</span>
          <span>Documento</span>
          <span>Fazendas</span>
          <span>Cultura</span>
          <span css={css({ textAlign: 'right' })}>Ações</span>
        </li>
        {producers.map((producer) => {
          const farmsPreview = takePreview(producer.farms);
          const cropsPreview = takePreview(producer.crops);
          const farmsText =
            farmsPreview.visible.length === 0
              ? '—'
              : farmsPreview.overflow > 0
                ? `${farmsPreview.visible.join(', ')}…`
                : farmsPreview.visible.join(', ');
          const farmsTitle =
            producer.farms.length > 0 ? producer.farms.join(', ') : undefined;

          return (
            <li
              key={producer.id}
              css={css({
                display: 'flex',
                flexDirection: 'column',
                gap: theme.space[3],
                padding: theme.space[4],
                borderRadius: theme.radius.lg,
                border: `1px solid ${theme.color.border.default}`,
                backgroundColor: theme.color.background.surface,
                boxShadow: theme.shadow.card,
                '@media (min-width: 768px)': {
                  ...desktopGrid,
                  borderRadius: 0,
                  border: 'none',
                  borderBottom: `1px solid ${theme.color.border.default}`,
                  textAlign: 'left'
                }
              })}
            >
              <div css={css({ minWidth: 0 })}>
                <span css={cellLabelCss}>Nome</span>
                <p
                  css={css({
                    margin: 0,
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  })}
                >
                  {producer.name}
                </p>
              </div>
              <div css={css({ minWidth: 0 })}>
                <span css={cellLabelCss}>Documento</span>
                <p
                  css={css({
                    margin: 0,
                    color: theme.color.text.secondary,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  })}
                >
                  {describeProducerDocument(
                    producer.document,
                    producer.documentType
                  )}
                </p>
              </div>
              <div css={css({ minWidth: 0 })}>
                <span css={cellLabelCss}>Fazendas</span>
                <p css={farmsCellCss} title={farmsTitle}>
                  {farmsText}
                </p>
              </div>
              <div css={css({ minWidth: 0 })}>
                <span css={cellLabelCss}>Cultura</span>
                {cropsPreview.visible.length === 0 ? (
                  <p
                    css={css({
                      margin: 0,
                      color: theme.color.text.secondary,
                      fontSize: theme.typography.small.fontSize
                    })}
                  >
                    —
                  </p>
                ) : (
                  <div
                    css={cropsRowCss}
                    title={
                      producer.crops.length > 0
                        ? producer.crops.join(', ')
                        : undefined
                    }
                  >
                    {cropsPreview.visible.map((crop) => (
                      <span key={crop} css={cropTagCss}>
                        {crop}
                      </span>
                    ))}
                    {cropsPreview.overflow > 0 ? (
                      <span css={ellipsisTagCss} aria-label="mais culturas">
                        …
                      </span>
                    ) : null}
                  </div>
                )}
              </div>
              <div
                css={css({
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: theme.space[2],
                  '@media (min-width: 768px)': {
                    justifyContent: 'flex-end',
                    flexWrap: 'nowrap'
                  }
                })}
              >
                <Link
                  to={`/producers/${producer.id}`}
                  aria-label="Ver"
                  css={actionIconLinkCss}
                >
                  <ViewIcon />
                </Link>
                <Link
                  to={`/producers/${producer.id}/edit`}
                  aria-label="Editar"
                  css={actionIconLinkCss}
                >
                  <EditIcon />
                </Link>
              </div>
            </li>
          );
        })}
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

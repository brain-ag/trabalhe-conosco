import { css, useTheme } from '@emotion/react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/atoms/Button';
import { EmptyState } from '../../components/molecules/EmptyState';
import { ErrorMessage } from '../../components/molecules/ErrorMessage';
import { LoadingState } from '../../components/molecules/LoadingState';
import { useListProducerFarmsQuery } from './api';
import { FarmList } from './FarmList';

export interface ProducerFarmsSectionProps {
  producerId: string;
}

export function ProducerFarmsSection({ producerId }: ProducerFarmsSectionProps) {
  const theme = useTheme();
  const { data, isLoading, isError, refetch } = useListProducerFarmsQuery(producerId);

  const addFarmLinkStyle = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '44px',
    padding: `${theme.space[2]} ${theme.space[4]}`,
    borderRadius: theme.radius.sm,
    border: `1px solid ${theme.color.brand.primary}`,
    backgroundColor: theme.color.brand.primary,
    color: theme.color.background.surface,
    fontWeight: 600,
    textDecoration: 'none',
    '&:hover': {
      filter: 'brightness(0.97)'
    }
  });

  return (
    <section
      aria-labelledby="producer-farms-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[3]
      })}
    >
      <div
        css={css({
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: theme.space[3]
        })}
      >
        <h2
          id="producer-farms-title"
          css={css({
            margin: 0,
            fontSize: theme.typography.h2.fontSize,
            fontWeight: theme.typography.h2.fontWeight,
            lineHeight: theme.typography.h2.lineHeight
          })}
        >
          Fazendas
        </h2>
        {!isLoading && !isError && data !== undefined && data.length > 0 ? (
          <Link to={`/producers/${producerId}/farms/new`} css={addFarmLinkStyle}>
            Adicionar fazenda
          </Link>
        ) : null}
      </div>

      {isLoading ? <LoadingState message="Carregando fazendas…" /> : null}

      {!isLoading && isError ? (
        <div
          css={css({
            display: 'flex',
            flexDirection: 'column',
            gap: theme.space[3]
          })}
        >
          <ErrorMessage
            variant="section"
            title="Erro"
            message="Não foi possível carregar as fazendas deste produtor."
          />
          <Button type="button" variant="secondary" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      ) : null}

      {!isLoading && !isError && data?.length === 0 ? (
        <EmptyState
          title="Nenhuma fazenda cadastrada"
          description="Cadastre a primeira fazenda deste produtor para começar a gestão de propriedades."
          action={
            <Link to={`/producers/${producerId}/farms/new`} css={addFarmLinkStyle}>
              Adicionar fazenda
            </Link>
          }
        />
      ) : null}

      {!isLoading && !isError && data !== undefined && data.length > 0 ? (
        <FarmList farms={data} />
      ) : null}
    </section>
  );
}

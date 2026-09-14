import { css, useTheme } from '@emotion/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorMessage } from '../components/molecules/ErrorMessage';
import { Breadcrumbs } from '../components/molecules/Breadcrumbs';
import { LoadingState } from '../components/molecules/LoadingState';
import { FarmForm } from '../features/farms/FarmForm';
import { useGetFarmQuery } from '../features/farms/api';
import type { FarmFormValues } from '../features/farms/schema';
import { useGetProducerQuery } from '../features/producers/api';
import { isNotFoundQueryError } from '../services/error-mapper';
import type { FarmLocationState } from '../services/types';

export function FarmFormPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const params = useParams<{ producerId?: string; farmId?: string }>();
  const farmId = params.farmId;
  const isEdit = typeof farmId === 'string' && farmId.length > 0;

  const {
    data: farm,
    isLoading: farmLoading,
    isError: farmError,
    error: farmQueryError
  } = useGetFarmQuery(farmId ?? '', { skip: !isEdit });

  const producerId = isEdit ? (farm?.producerId ?? '') : (params.producerId ?? '');

  const {
    data: producer,
    isLoading: producerLoading,
    isError: producerError,
    error: producerQueryError
  } = useGetProducerQuery(producerId, {
    skip: producerId.length === 0
  });

  const title = isEdit ? 'Editar fazenda' : 'Nova fazenda';

  if (isEdit && farmLoading) {
    return (
      <section aria-labelledby="farm-form-title">
        <h1 id="farm-form-title">{title}</h1>
        <LoadingState message="Carregando fazenda…" />
      </section>
    );
  }

  if (isEdit && (farmError || farm === undefined)) {
    const notFound = isNotFoundQueryError(farmQueryError);
    return (
      <section
        aria-labelledby="farm-form-title"
        css={css({
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[4]
        })}
      >
        <h1 id="farm-form-title">{title}</h1>
        <ErrorMessage
          variant="page"
          title={notFound ? 'Fazenda não encontrada' : 'Erro'}
          message={
            notFound
              ? 'A fazenda solicitada não existe ou foi removida.'
              : 'Não foi possível carregar a fazenda para edição.'
          }
        />
        <Link to="/producers">Voltar para produtores</Link>
      </section>
    );
  }

  if (producerId.length === 0 || producerLoading) {
    return (
      <section aria-labelledby="farm-form-title">
        <h1 id="farm-form-title">{title}</h1>
        <LoadingState message="Carregando contexto do produtor…" />
      </section>
    );
  }

  if (producerError || producer === undefined) {
    const notFound = isNotFoundQueryError(producerQueryError);
    return (
      <section
        aria-labelledby="farm-form-title"
        css={css({
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[4]
        })}
      >
        <h1 id="farm-form-title">{title}</h1>
        <ErrorMessage
          variant="page"
          title={notFound ? 'Produtor não encontrado' : 'Erro'}
          message={
            notFound
              ? 'O produtor solicitado não existe ou foi removido.'
              : 'Não foi possível carregar o produtor.'
          }
        />
        <Link to="/producers">Voltar para produtores</Link>
      </section>
    );
  }

  const initialValues: FarmFormValues | undefined =
    farm === undefined
      ? undefined
      : {
          name: farm.name,
          city: farm.city,
          state: farm.state,
          totalArea: farm.totalArea,
          agriculturalArea: farm.agriculturalArea,
          vegetationArea: farm.vegetationArea
        };

  return (
    <section
      aria-labelledby="farm-form-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[4]
      })}
    >
      <Breadcrumbs
        items={[
          { label: 'Produtores', to: '/producers' },
          { label: producer.name, to: `/producers/${producer.id}` },
          { label: isEdit ? (farm?.name ?? 'Editar') : 'Nova fazenda' }
        ]}
      />

      <h1
        id="farm-form-title"
        css={css({
          margin: 0,
          fontSize: theme.typography.h1.fontSize,
          fontWeight: theme.typography.h1.fontWeight,
          lineHeight: theme.typography.h1.lineHeight
        })}
      >
        {title}
      </h1>

      <p
        css={css({
          margin: 0,
          color: theme.color.text.secondary
        })}
      >
        {isEdit ? 'Altere os dados da fazenda e salve.' : 'Preencha os dados da nova fazenda.'}
      </p>

      <FarmForm
        mode={isEdit ? 'edit' : 'create'}
        producerId={producer.id}
        farmId={farmId}
        initialValues={initialValues}
        onCancel={() => {
          if (isEdit) {
            void navigate(`/farms/${farmId}`);
            return;
          }
          void navigate(`/producers/${producer.id}`);
        }}
        onSuccess={(saved) => {
          const state: FarmLocationState = {
            flash: {
              kind: isEdit ? 'updated' : 'created',
              message: isEdit
                ? 'Fazenda atualizada com sucesso.'
                : 'Fazenda criada com sucesso.'
            }
          };
          void navigate(`/farms/${saved.id}`, { state });
        }}
      />
    </section>
  );
}

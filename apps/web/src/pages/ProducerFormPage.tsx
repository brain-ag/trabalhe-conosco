import { css, useTheme } from '@emotion/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ErrorMessage } from '../components/molecules/ErrorMessage';
import { LoadingState } from '../components/molecules/LoadingState';
import { ProducerForm } from '../features/producers/ProducerForm';
import { useGetProducerQuery } from '../features/producers/api';
import { formatDocumentForDisplay } from '../features/producers/document';
import { isNotFoundQueryError } from '../services/error-mapper';
import type { ProducerLocationState } from '../services/types';

export function ProducerFormPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const params = useParams();
  const producerId = params.producerId;
  const isEdit = typeof producerId === 'string' && producerId.length > 0;
  const {
    data: producer,
    isLoading,
    isError,
    error
  } = useGetProducerQuery(producerId ?? '', {
    skip: !isEdit
  });

  const title = isEdit ? 'Editar produtor' : 'Novo produtor';

  if (isEdit && isLoading) {
    return (
      <section aria-labelledby="producer-form-title">
        <h1 id="producer-form-title">{title}</h1>
        <LoadingState message="Carregando produtor…" />
      </section>
    );
  }

  if (isEdit && (isError || producer === undefined)) {
    const notFound = isNotFoundQueryError(error);

    return (
      <section
        aria-labelledby="producer-form-title"
        css={css({
          display: 'flex',
          flexDirection: 'column',
          gap: theme.space[4]
        })}
      >
        <h1 id="producer-form-title">{title}</h1>
        <ErrorMessage
          variant="page"
          title={notFound ? 'Produtor não encontrado' : 'Erro'}
          message={
            notFound
              ? 'O produtor solicitado não existe ou foi removido.'
              : 'Não foi possível carregar o produtor para edição.'
          }
        />
        <Link to="/producers">Voltar para produtores</Link>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="producer-form-title"
      css={css({
        display: 'flex',
        flexDirection: 'column',
        gap: theme.space[4]
      })}
    >
      <h1
        id="producer-form-title"
        css={css({
          margin: 0,
          fontSize: theme.typography.h1.fontSize,
          fontWeight: theme.typography.h1.fontWeight,
          lineHeight: theme.typography.h1.lineHeight
        })}
      >
        {title}
      </h1>

      <ProducerForm
        mode={isEdit ? 'edit' : 'create'}
        producerId={producerId}
        initialValues={
          producer === undefined
            ? undefined
            : {
                name: producer.name,
                document: formatDocumentForDisplay(
                  producer.document,
                  producer.documentType
                )
              }
        }
        onCancel={() => {
          if (isEdit) {
            void navigate(`/producers/${producerId}`);
            return;
          }
          void navigate('/producers');
        }}
        onSuccess={(saved) => {
          const state: ProducerLocationState = {
            flash: {
              kind: isEdit ? 'updated' : 'created',
              message: isEdit
                ? 'Produtor atualizado com sucesso.'
                : 'Produtor criado com sucesso.'
            }
          };
          void navigate(`/producers/${saved.id}`, { state });
        }}
      />
    </section>
  );
}

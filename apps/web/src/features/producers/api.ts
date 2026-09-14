import { brainAgricultureApi } from '../../services/api';
import type {
  CreateProducerRequest,
  PaginatedProducerResponse,
  ProducerResponse,
  UpdateProducerRequest
} from '../../services/types';

export interface ListProducersArgs {
  page?: number;
  pageSize?: number;
  name?: string;
  document?: string;
  farm?: string;
  crop?: string;
}

function omitEmpty(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

export const producersApi = brainAgricultureApi.injectEndpoints({
  endpoints: (build) => ({
    listProducers: build.query<PaginatedProducerResponse, ListProducersArgs | undefined>({
      query: (args) => {
        const page = args?.page ?? 1;
        const pageSize = args?.pageSize ?? 20;
        const name = omitEmpty(args?.name);
        const document = omitEmpty(args?.document);
        const farm = omitEmpty(args?.farm);
        const crop = omitEmpty(args?.crop);
        return {
          url: '/producers',
          params: {
            page,
            pageSize,
            ...(name !== undefined ? { name } : {}),
            ...(document !== undefined ? { document } : {}),
            ...(farm !== undefined ? { farm } : {}),
            ...(crop !== undefined ? { crop } : {})
          }
        };
      },
      providesTags: (result) =>
        result === undefined
          ? [{ type: 'Producer', id: 'LIST' }]
          : [
              { type: 'Producer', id: 'LIST' },
              ...result.items.map((producer) => ({
                type: 'Producer' as const,
                id: producer.id
              }))
            ]
    }),
    getProducer: build.query<ProducerResponse, string>({
      query: (producerId) => `/producers/${producerId}`,
      providesTags: (_result, _error, producerId) => [
        { type: 'Producer', id: producerId }
      ]
    }),
    createProducer: build.mutation<ProducerResponse, CreateProducerRequest>({
      query: (body) => ({
        url: '/producers',
        method: 'POST',
        body
      }),
      invalidatesTags: [{ type: 'Producer', id: 'LIST' }, 'Dashboard']
    }),
    updateProducer: build.mutation<
      ProducerResponse,
      { producerId: string; body: UpdateProducerRequest }
    >({
      query: ({ producerId, body }) => ({
        url: `/producers/${producerId}`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (_result, _error, { producerId }) => [
        { type: 'Producer', id: 'LIST' },
        { type: 'Producer', id: producerId },
        'Dashboard'
      ]
    }),
    deleteProducer: build.mutation<null, string>({
      query: (producerId) => ({
        url: `/producers/${producerId}`,
        method: 'DELETE'
      }),
      transformResponse: () => null,
      invalidatesTags: (_result, _error, producerId) => [
        { type: 'Producer', id: 'LIST' },
        { type: 'Producer', id: producerId },
        'Dashboard'
      ]
    })
  })
});

export const {
  useListProducersQuery,
  useGetProducerQuery,
  useCreateProducerMutation,
  useUpdateProducerMutation,
  useDeleteProducerMutation
} = producersApi;

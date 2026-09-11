import { brainAgricultureApi } from '../../services/api';
import type {
  CreateFarmRequest,
  FarmResponse,
  UpdateFarmRequest
} from '../../services/types';

function producerFarmsListTag(producerId: string) {
  return { type: 'Farm' as const, id: `PRODUCER-${producerId}` };
}

export const farmsApi = brainAgricultureApi.injectEndpoints({
  endpoints: (build) => ({
    listProducerFarms: build.query<FarmResponse[], string>({
      query: (producerId) => `/producers/${producerId}/farms`,
      providesTags: (result, _error, producerId) =>
        result === undefined
          ? [producerFarmsListTag(producerId)]
          : [
              producerFarmsListTag(producerId),
              ...result.map((farm) => ({ type: 'Farm' as const, id: farm.id }))
            ]
    }),
    getFarm: build.query<FarmResponse, string>({
      query: (farmId) => `/farms/${farmId}`,
      providesTags: (_result, _error, farmId) => [{ type: 'Farm', id: farmId }]
    }),
    createFarm: build.mutation<
      FarmResponse,
      { producerId: string; body: CreateFarmRequest }
    >({
      query: ({ producerId, body }) => ({
        url: `/producers/${producerId}/farms`,
        method: 'POST',
        body
      }),
      invalidatesTags: (_result, _error, { producerId }) => [
        producerFarmsListTag(producerId),
        'Dashboard'
      ]
    }),
    updateFarm: build.mutation<
      FarmResponse,
      { farmId: string; producerId: string; body: UpdateFarmRequest }
    >({
      query: ({ farmId, body }) => ({
        url: `/farms/${farmId}`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (_result, _error, { farmId, producerId }) => [
        producerFarmsListTag(producerId),
        { type: 'Farm', id: farmId },
        'Dashboard'
      ]
    }),
    deleteFarm: build.mutation<
      null,
      { farmId: string; producerId: string }
    >({
      query: ({ farmId }) => ({
        url: `/farms/${farmId}`,
        method: 'DELETE'
      }),
      transformResponse: () => null,
      invalidatesTags: (_result, _error, { farmId, producerId }) => [
        producerFarmsListTag(producerId),
        { type: 'Farm', id: farmId },
        'Dashboard'
      ]
    })
  })
});

export const {
  useListProducerFarmsQuery,
  useGetFarmQuery,
  useCreateFarmMutation,
  useUpdateFarmMutation,
  useDeleteFarmMutation
} = farmsApi;

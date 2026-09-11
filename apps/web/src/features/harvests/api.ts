import { brainAgricultureApi } from '../../services/api';
import type {
  AssociateCropRequest,
  CreateHarvestRequest,
  CropResponse,
  HarvestResponse,
  UpdateHarvestRequest
} from '../../services/types';

function farmHarvestsListTag(farmId: string) {
  return { type: 'Harvest' as const, id: `FARM-${farmId}` };
}

export const harvestsApi = brainAgricultureApi.injectEndpoints({
  endpoints: (build) => ({
    listFarmHarvests: build.query<HarvestResponse[], string>({
      query: (farmId) => `/farms/${farmId}/harvests`,
      providesTags: (result, _error, farmId) =>
        result === undefined
          ? [farmHarvestsListTag(farmId)]
          : [
              farmHarvestsListTag(farmId),
              ...result.map((harvest) => ({
                type: 'Harvest' as const,
                id: harvest.id
              }))
            ]
    }),
    createHarvest: build.mutation<
      HarvestResponse,
      { farmId: string; body: CreateHarvestRequest }
    >({
      query: ({ farmId, body }) => ({
        url: `/farms/${farmId}/harvests`,
        method: 'POST',
        body
      }),
      invalidatesTags: (_result, _error, { farmId }) => [
        farmHarvestsListTag(farmId),
        'Dashboard'
      ]
    }),
    updateHarvest: build.mutation<
      HarvestResponse,
      { harvestId: string; farmId: string; body: UpdateHarvestRequest }
    >({
      query: ({ harvestId, body }) => ({
        url: `/harvests/${harvestId}`,
        method: 'PATCH',
        body
      }),
      invalidatesTags: (_result, _error, { harvestId, farmId }) => [
        farmHarvestsListTag(farmId),
        { type: 'Harvest', id: harvestId },
        'Dashboard'
      ]
    }),
    deleteHarvest: build.mutation<
      null,
      { harvestId: string; farmId: string }
    >({
      query: ({ harvestId }) => ({
        url: `/harvests/${harvestId}`,
        method: 'DELETE'
      }),
      transformResponse: () => null,
      invalidatesTags: (_result, _error, { harvestId, farmId }) => [
        farmHarvestsListTag(farmId),
        { type: 'Harvest', id: harvestId },
        'Dashboard'
      ]
    }),
    associateCrop: build.mutation<
      CropResponse,
      { harvestId: string; farmId: string; body: AssociateCropRequest }
    >({
      query: ({ harvestId, body }) => ({
        url: `/harvests/${harvestId}/crops`,
        method: 'POST',
        body
      }),
      invalidatesTags: (_result, _error, { harvestId, farmId }) => [
        farmHarvestsListTag(farmId),
        { type: 'Harvest', id: harvestId },
        'Dashboard'
      ]
    }),
    disassociateCrop: build.mutation<
      null,
      { harvestId: string; farmId: string; cropId: string }
    >({
      query: ({ harvestId, cropId }) => ({
        url: `/harvests/${harvestId}/crops/${cropId}`,
        method: 'DELETE'
      }),
      transformResponse: () => null,
      invalidatesTags: (_result, _error, { harvestId, farmId }) => [
        farmHarvestsListTag(farmId),
        { type: 'Harvest', id: harvestId },
        'Dashboard'
      ]
    })
  })
});

export const {
  useListFarmHarvestsQuery,
  useCreateHarvestMutation,
  useUpdateHarvestMutation,
  useDeleteHarvestMutation,
  useAssociateCropMutation,
  useDisassociateCropMutation
} = harvestsApi;

import { brainAgricultureApi } from '../../services/api';
import type { DashboardResponse } from '../../services/types';

export const dashboardApi = brainAgricultureApi.injectEndpoints({
  endpoints: (build) => ({
    getDashboard: build.query<DashboardResponse, undefined>({
      query: () => '/dashboard',
      providesTags: ['Dashboard']
    })
  })
});

export const { useGetDashboardQuery } = dashboardApi;

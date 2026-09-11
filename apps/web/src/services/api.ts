import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_BASE_URL } from '../config/env';

export const brainAgricultureApi = createApi({
  reducerPath: 'brainAgricultureApi',
  baseQuery: fetchBaseQuery({
    baseUrl: API_BASE_URL
  }),
  tagTypes: ['Producer', 'Farm', 'Harvest', 'Dashboard'],
  endpoints: () => ({})
});

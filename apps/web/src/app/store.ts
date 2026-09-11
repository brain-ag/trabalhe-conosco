import { configureStore } from '@reduxjs/toolkit';
import { brainAgricultureApi } from '../services/api';

export function createAppStore() {
  return configureStore({
    reducer: {
      [brainAgricultureApi.reducerPath]: brainAgricultureApi.reducer
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(brainAgricultureApi.middleware)
  });
}

export type AppStore = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

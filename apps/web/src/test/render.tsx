import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { Providers } from '../app/providers';
import { createAppStore, type AppStore } from '../app/store';

interface ProvidersWrapperProps {
  children: ReactNode;
  route?: string;
  store?: AppStore;
}

function ProvidersWrapper({
  children,
  route = '/',
  store
}: ProvidersWrapperProps) {
  return (
    <Providers store={store ?? createAppStore()}>
      <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
    </Providers>
  );
}

interface RenderWithProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
  route?: string;
  store?: AppStore;
}

export function renderWithProviders(
  ui: ReactElement,
  { route = '/', store, ...options }: RenderWithProvidersOptions = {}
) {
  const appStore = store ?? createAppStore();

  return {
    store: appStore,
    ...render(ui, {
      wrapper: ({ children }) => (
        <ProvidersWrapper route={route} store={appStore}>
          {children}
        </ProvidersWrapper>
      ),
      ...options
    })
  };
}

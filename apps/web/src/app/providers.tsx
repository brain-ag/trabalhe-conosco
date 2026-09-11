import { ThemeProvider } from '@emotion/react';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { GlobalStyles } from '../styles/global-styles';
import { theme } from '../styles/theme';
import { createAppStore, type AppStore } from './store';

interface ProvidersProps {
  children: ReactNode;
  store?: AppStore;
}

export function Providers({ children, store }: ProvidersProps) {
  const appStore = store ?? createAppStore();

  return (
    <Provider store={appStore}>
      <ThemeProvider theme={theme}>
        <GlobalStyles />
        {children}
      </ThemeProvider>
    </Provider>
  );
}

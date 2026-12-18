import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { i18n as I18n } from 'i18next';
import { useMemo } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';

import { SessionProvider, type SessionStore } from '@/features/auth';

import { APP_ROUTES } from './routes';

export interface AppProps {
  queryClient: QueryClient;
  sessionStore: SessionStore;
  i18n: I18n;
}

export function App({ queryClient, sessionStore, i18n }: AppProps) {
  // 用浏览器历史记录的路由,不用 #
  const router = useMemo(() => createBrowserRouter(APP_ROUTES), []);
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider store={sessionStore}>
          <RouterProvider router={router} />
        </SessionProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}

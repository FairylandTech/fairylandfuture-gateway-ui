import { render } from '@testing-library/react';

import { App } from '@/app/app';
import { I18N_RESOURCES } from '@/app/i18n-resources';
import { createQueryClient } from '@/app/query-client';
import {
  clearQueriesOnSignOut,
  connectSessionToHttpClient,
  createSessionStore,
} from '@/features/auth';
import { createI18n } from '@/shared/i18n/i18n';
import { getLanguageFromPath } from '@/shared/i18n/language';

/**
 * 在指定的地址渲染整个应用,与 main.tsx 的装配相同。每次都用新的会话、查询缓存和 i18next。
 */
export function renderApp(url: string) {
  window.history.pushState({}, '', url);
  const sessionStore = createSessionStore();
  connectSessionToHttpClient(sessionStore);
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({
    queries: { ...queryClient.getDefaultOptions().queries, retry: false },
  });
  clearQueriesOnSignOut(sessionStore, queryClient);
  const i18n = createI18n(I18N_RESOURCES, getLanguageFromPath(window.location.pathname));
  const view = render(<App queryClient={queryClient} sessionStore={sessionStore} i18n={i18n} />);
  return { ...view, sessionStore, queryClient };
}

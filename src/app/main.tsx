import '@/shared/theme/global.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import {
  clearQueriesOnSignOut,
  connectSessionToHttpClient,
  createSessionStore,
} from '@/features/auth';
import { createI18n } from '@/shared/i18n/i18n';
import { getLanguageFromPath } from '@/shared/i18n/language';

import { App } from './app';
import { I18N_RESOURCES } from './i18n-resources';
import { createQueryClient } from './query-client';

const sessionStore = createSessionStore();
// 在第一个请求之前接入会话
connectSessionToHttpClient(sessionStore);
const queryClient = createQueryClient();
clearQueriesOnSignOut(sessionStore, queryClient);
const i18n = createI18n(I18N_RESOURCES, getLanguageFromPath(window.location.pathname));

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(
    <StrictMode>
      <App queryClient={queryClient} sessionStore={sessionStore} i18n={i18n} />
    </StrictMode>,
  );
}

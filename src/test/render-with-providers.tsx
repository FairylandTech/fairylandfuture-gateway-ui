import { LoadingOutlined } from '@ant-design/icons';
import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { App as AntApp, ConfigProvider } from 'antd';
import type { ReactElement } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { I18N_RESOURCES } from '@/app/i18n-resources';
import { createQueryClient } from '@/app/query-client';
import {
  connectSessionToHttpClient,
  createSessionStore,
  SessionProvider,
  type CurrentUser,
} from '@/features/auth';
import { createI18n } from '@/shared/i18n/i18n';
import { getLanguageFromPath } from '@/shared/i18n/language';

export interface RenderOptions {
  /** 当前地址,决定语言 */
  path?: string;
  user?: CurrentUser;
}

/**
 * 在完整的 Provider 里渲染一个组件:i18next、查询缓存、已登录的会话、数据路由(useBlocker 需要)、Ant Design。
 */
export function renderWithProviders(ui: ReactElement, { path = '/', user }: RenderOptions = {}) {
  const sessionStore = createSessionStore();
  sessionStore
    .getState()
    .signIn('gwk_test_key', user ?? { id: 1, name: 'admin', role: 'ADMIN' }, false);
  connectSessionToHttpClient(sessionStore);
  const queryClient = createQueryClient();
  queryClient.setDefaultOptions({ queries: { retry: false }, mutations: { retry: false } });
  const i18n = createI18n(I18N_RESOURCES, getLanguageFromPath(path));
  const router = createMemoryRouter([{ path: '*', element: ui }], { initialEntries: [path] });
  const view = render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <SessionProvider store={sessionStore}>
          {/* jsdom 里动画不会结束,关掉动画,对话框关闭后立即移除内容 */}
          <ConfigProvider
            button={{ autoInsertSpace: false, loadingIcon: <LoadingOutlined aria-hidden /> }}
            theme={{ token: { motion: false } }}
          >
            <AntApp>
              <RouterProvider router={router} />
            </AntApp>
          </ConfigProvider>
        </SessionProvider>
      </QueryClientProvider>
    </I18nextProvider>,
  );
  return { ...view, router, queryClient, sessionStore };
}

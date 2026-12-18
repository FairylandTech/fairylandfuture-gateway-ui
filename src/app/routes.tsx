import type { RouteObject } from 'react-router';

import { NotFoundPage } from '@/pages/not-found-page';
import { FEATURE_FLAGS } from '@/shared/config/feature-flags';
import { ROUTE_PATHS } from '@/shared/config/route-paths';

import { AppShell } from './app-shell';
import { InitialLoading } from './initial-loading';
import { AppLayout } from './layout/app-layout';
import { RequireAdmin } from './require-admin';
import { RequireAuth } from './require-auth';
import { RouteErrorBoundary } from './route-error-boundary';
import type { RouteHandle } from './route-handle';

const SITES_PARENT = [
  { titleKey: 'sites', path: ROUTE_PATHS.sites },
] satisfies RouteHandle['parents'];
const USERS_PARENT = [
  { titleKey: 'users', path: ROUTE_PATHS.users },
] satisfies RouteHandle['parents'];

/** 页面按路由懒加载 */
const loadPendingPage = async () => ({
  Component: (await import('@/pages/pending-page')).PendingPage,
});

function page(
  path: string | undefined,
  handle: RouteHandle,
  lazy: RouteObject['lazy'],
): RouteObject {
  return path === undefined ? { index: true, handle, lazy } : { path, handle, lazy };
}

function trimLeadingSlash(path: string): string {
  return path.replace(/^\//, '');
}

const adminRoutes: RouteObject[] = [
  page(trimLeadingSlash(ROUTE_PATHS.users), { titleKey: 'users' }, loadPendingPage),
  page('users/:userId', { titleKey: 'userDetail', parents: USERS_PARENT }, loadPendingPage),
  page(trimLeadingSlash(ROUTE_PATHS.auditLogs), { titleKey: 'auditLogs' }, loadPendingPage),
  page(trimLeadingSlash(ROUTE_PATHS.system), { titleKey: 'system' }, loadPendingPage),
];
if (FEATURE_FLAGS.plugins) {
  adminRoutes.push(
    page(trimLeadingSlash(ROUTE_PATHS.plugins), { titleKey: 'plugins' }, loadPendingPage),
  );
}

/**
 * 路由表只定义一次,挂在可选的语言段 zh-CN? 下面:/sites 是英文,/zh-CN/sites 是中文。
 * 页面的路径不能以 /api/、/ui/、/.well-known/、/assets/、/healthz 开头,routes.test.ts 会检查。
 */
export const APP_ROUTES: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    // 第一次打开时页面的代码还在加载,先什么都不画,避免出现与主题不一致的内容
    HydrateFallback: InitialLoading,
    children: [
      {
        path: 'zh-CN?',
        errorElement: <RouteErrorBoundary />,
        children: [
          {
            path: trimLeadingSlash(ROUTE_PATHS.login),
            handle: { titleKey: 'login' } satisfies RouteHandle,
            lazy: async () => ({ Component: (await import('@/pages/login-page')).LoginPage }),
          },
          {
            element: <RequireAuth />,
            children: [
              {
                element: <AppLayout />,
                children: [
                  page(undefined, { titleKey: 'overview' }, loadPendingPage),
                  page(trimLeadingSlash(ROUTE_PATHS.sites), { titleKey: 'sites' }, loadPendingPage),
                  page(
                    trimLeadingSlash(ROUTE_PATHS.newSite),
                    { titleKey: 'newSite', parents: SITES_PARENT },
                    loadPendingPage,
                  ),
                  {
                    path: 'sites/:siteId',
                    children: [
                      page(
                        undefined,
                        { titleKey: 'siteOverview', parents: SITES_PARENT },
                        loadPendingPage,
                      ),
                      page(
                        'domains',
                        { titleKey: 'siteDomains', parents: SITES_PARENT },
                        loadPendingPage,
                      ),
                      page(
                        'rules',
                        { titleKey: 'siteRules', parents: SITES_PARENT },
                        loadPendingPage,
                      ),
                      page(
                        'releases',
                        { titleKey: 'siteReleases', parents: SITES_PARENT },
                        loadPendingPage,
                      ),
                      page(
                        'keys',
                        { titleKey: 'siteKeys', parents: SITES_PARENT },
                        loadPendingPage,
                      ),
                      page(
                        'settings',
                        { titleKey: 'siteSettings', parents: SITES_PARENT },
                        loadPendingPage,
                      ),
                    ],
                  },
                  page(
                    trimLeadingSlash(ROUTE_PATHS.upstreams),
                    { titleKey: 'upstreams' },
                    loadPendingPage,
                  ),
                  page(
                    trimLeadingSlash(ROUTE_PATHS.apiKeys),
                    { titleKey: 'apiKeys' },
                    loadPendingPage,
                  ),
                  { element: <RequireAdmin />, children: adminRoutes },
                  {
                    path: '*',
                    handle: { titleKey: 'notFound' } satisfies RouteHandle,
                    Component: NotFoundPage,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

import type { ComponentType } from 'react';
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
const ADMIN_PARENT = [{ titleKey: 'administration' }] satisfies RouteHandle['parents'];
const USERS_PARENT = [
  ...ADMIN_PARENT,

  { titleKey: 'users', path: ROUTE_PATHS.users },
] satisfies RouteHandle['parents'];

/** 页面按路由懒加载。页面只用具名导出 */
function lazyPage<Name extends string>(
  load: () => Promise<Record<Name, ComponentType>>,
  name: Name,
): RouteObject['lazy'] {
  return async () => ({ Component: (await load())[name] });
}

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

function sitePage(
  path: string | undefined,
  titleKey: RouteHandle['titleKey'],
  lazy: RouteObject['lazy'],
): RouteObject {
  return page(path, { titleKey, parents: SITES_PARENT, hasDetail: true }, lazy);
}

const siteRoutes: RouteObject[] = [
  sitePage(
    undefined,
    'siteOverview',
    lazyPage(() => import('@/pages/site-overview-page'), 'SiteOverviewPage'),
  ),
  sitePage(
    'domains',
    'siteDomains',
    lazyPage(() => import('@/pages/site-domains-page'), 'SiteDomainsPage'),
  ),
  sitePage(
    'rules',
    'siteRules',
    lazyPage(() => import('@/pages/site-rules-page'), 'SiteRulesPage'),
  ),
  sitePage(
    'plugins',
    'sitePlugins',
    lazyPage(() => import('@/pages/site-plugins-page'), 'SitePluginsPage'),
  ),
  sitePage(
    'releases',
    'siteReleases',
    lazyPage(() => import('@/pages/site-releases-page'), 'SiteReleasesPage'),
  ),
  sitePage(
    'keys',
    'siteKeys',
    lazyPage(() => import('@/pages/site-keys-page'), 'SiteKeysPage'),
  ),
  sitePage(
    'settings',
    'siteSettings',
    lazyPage(() => import('@/pages/site-settings-page'), 'SiteSettingsPage'),
  ),
];

const adminRoutes: RouteObject[] = [
  page(
    trimLeadingSlash(ROUTE_PATHS.users),
    { titleKey: 'users', parents: ADMIN_PARENT },
    lazyPage(() => import('@/pages/users-page'), 'UsersPage'),
  ),
  page(
    'users/:userId',
    { titleKey: 'userDetail', parents: USERS_PARENT, hasDetail: true, isDetailTitle: true },
    lazyPage(() => import('@/pages/user-detail-page'), 'UserDetailPage'),
  ),
  page(
    trimLeadingSlash(ROUTE_PATHS.auditLogs),
    { titleKey: 'auditLogs', parents: ADMIN_PARENT },
    lazyPage(() => import('@/pages/audit-logs-page'), 'AuditLogsPage'),
  ),
  page(
    trimLeadingSlash(ROUTE_PATHS.system),
    { titleKey: 'system', parents: ADMIN_PARENT },
    lazyPage(() => import('@/pages/system-page'), 'SystemPage'),
  ),
];
if (FEATURE_FLAGS.plugins) {
  adminRoutes.push(
    page(
      trimLeadingSlash(ROUTE_PATHS.plugins),
      { titleKey: 'plugins', parents: ADMIN_PARENT },
      lazyPage(() => import('@/pages/plugins-page'), 'PluginsPage'),
    ),
  );
}

const signedInRoutes: RouteObject[] = [
  page(
    undefined,
    { titleKey: 'overview' },
    lazyPage(() => import('@/pages/overview-page'), 'OverviewPage'),
  ),
  page(
    trimLeadingSlash(ROUTE_PATHS.sites),
    { titleKey: 'sites' },
    lazyPage(() => import('@/pages/sites-page'), 'SitesPage'),
  ),
  page(
    trimLeadingSlash(ROUTE_PATHS.newSite),
    { titleKey: 'newSite', parents: SITES_PARENT },
    lazyPage(() => import('@/pages/new-site-page'), 'NewSitePage'),
  ),
  {
    path: 'sites/:siteId',
    lazy: lazyPage(() => import('@/pages/site-detail-layout'), 'SiteDetailLayout'),
    children: siteRoutes,
  },
  page(
    trimLeadingSlash(ROUTE_PATHS.upstreams),
    { titleKey: 'upstreams' },
    lazyPage(() => import('@/pages/upstreams-page'), 'UpstreamsPage'),
  ),
  page(
    trimLeadingSlash(ROUTE_PATHS.apiKeys),
    { titleKey: 'apiKeys' },
    lazyPage(() => import('@/pages/api-keys-page'), 'ApiKeysPage'),
  ),
  { element: <RequireAdmin />, children: adminRoutes },
  { path: '*', handle: { titleKey: 'notFound' } satisfies RouteHandle, Component: NotFoundPage },
];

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
            lazy: lazyPage(() => import('@/pages/login-page'), 'LoginPage'),
          },
          {
            element: <RequireAuth />,
            children: [{ element: <AppLayout />, children: signedInRoutes }],
          },
        ],
      },
    ],
  },
];

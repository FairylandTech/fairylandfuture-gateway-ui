/**
 * 页面的路径,不带语言前缀。生成链接时交给 shared/i18n 的方法加上前缀,业务代码不手写前缀。
 */
export const ROUTE_PATHS = {
  login: '/login',
  overview: '/',
  sites: '/sites',
  newSite: '/sites/new',
  upstreams: '/upstreams',
  apiKeys: '/api-keys',
  users: '/users',
  auditLogs: '/audit-logs',
  system: '/system',
  plugins: '/plugins',
} as const;

export type SiteSection =
  'overview' | 'domains' | 'rules' | 'plugins' | 'releases' | 'keys' | 'settings';

export function buildSitePath(siteId: number | string, section: SiteSection = 'overview'): string {
  const base = `/sites/${encodeURIComponent(String(siteId))}`;
  return section === 'overview' ? base : `${base}/${section}`;
}

export function buildUserPath(userId: number | string): string {
  return `/users/${encodeURIComponent(String(userId))}`;
}

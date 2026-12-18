import type { RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';

import { RESERVED_PATH_PREFIXES } from '@/shared/config/app-constants';

import { APP_ROUTES } from './routes';

function collectPaths(routes: RouteObject[], parent = ''): string[] {
  return routes.flatMap((route) => {
    const path = route.path ? `${parent}/${route.path}`.replace(/\/+/g, '/') : parent;
    return [path, ...collectPaths(route.children ?? [], path)];
  });
}

describe('路由表', () => {
  const paths = collectPaths(APP_ROUTES).map((path) => path.replace(/^\/zh-CN\?/, '') || '/');

  it('页面的路径不使用转给 manager 的前缀和静态资源的前缀', () => {
    for (const path of paths) {
      for (const prefix of RESERVED_PATH_PREFIXES) {
        expect(`${path}/`.startsWith(prefix.endsWith('/') ? prefix : `${prefix}/`)).toBe(false);
      }
    }
  });

  it('路由表挂在可选的语言段下面,只定义一次', () => {
    expect(
      collectPaths(APP_ROUTES)
        .filter((path) => path.includes('zh-CN'))
        .every((path) => path.startsWith('/zh-CN?')),
    ).toBe(true);
    expect(paths).toContain('/sites/:siteId/domains');
    expect(paths).toContain('/audit-logs');
  });
});

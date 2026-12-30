import { useQueries } from '@tanstack/react-query';

import { useIsAdmin } from '@/features/auth';
import { getSiteQueryOptions, type Site } from '@/features/sites';
import { getUpstreamQueryOptions, type Upstream } from '@/features/upstreams';
import { getUserQueryOptions, type User } from '@/features/users';

import type { RecentVisit } from '../model/recent-visits';

export interface RecentVisitObjects {
  sites: ReadonlyMap<number, Site>;
  upstreams: ReadonlyMap<number, Upstream>;
  users: ReadonlyMap<number, User>;
}

function getIds(visits: readonly RecentVisit[], kind: 'site' | 'upstream' | 'user'): number[] {
  return visits.flatMap((visit) => (visit.kind === kind ? [visit.id] : []));
}

function indexById<T extends { id: number }>(
  results: readonly { data: T | undefined; isError: boolean }[],
): Map<number, T> {
  // 重新读取时发现已经被删除的,缓存里还有旧数据,也不显示
  return new Map(
    results.flatMap(({ data, isError }) => (data && !isError ? [[data.id, data] as const] : [])),
  );
}

/**
 * 逐个读取最近访问过的对象,用来显示名称。最多 5 个,不加载完整的列表。
 * 已经删除或者没有权限的读不到,不显示。
 */
export function useRecentVisitObjects(
  visits: readonly RecentVisit[],
  isEnabled: boolean,
): RecentVisitObjects {
  const isAdmin = useIsAdmin();
  const sites = useQueries({
    queries: getIds(visits, 'site').map((id) => ({
      ...getSiteQueryOptions(id),
      enabled: isEnabled,
    })),
    combine: indexById,
  });
  const upstreams = useQueries({
    queries: getIds(visits, 'upstream').map((id) => ({
      ...getUpstreamQueryOptions(id),
      enabled: isEnabled,
    })),
    combine: indexById,
  });
  const users = useQueries({
    queries: getIds(visits, 'user').map((id) => ({
      ...getUserQueryOptions(id),
      // 只有管理员能读取用户
      enabled: isEnabled && isAdmin,
    })),
    combine: indexById,
  });
  return { sites, upstreams, users };
}

/** 最近访问:页面、站点、后端、用户。只记编号,显示时用当前能看到的数据查出名称,查不到的不显示 */
export type RecentVisit =
  | { kind: 'page'; page: string }
  | { kind: 'site'; id: number }
  | { kind: 'upstream'; id: number }
  | { kind: 'user'; id: number };

export const MAX_RECENT_VISITS = 5;

export function getRecentVisitKey(visit: RecentVisit): string {
  return visit.kind === 'page' ? `page:${visit.page}` : `${visit.kind}:${String(visit.id)}`;
}

/** 放到最前面,去掉重复的,最多保留 MAX_RECENT_VISITS 个 */
export function addRecentVisit(visits: readonly RecentVisit[], visit: RecentVisit): RecentVisit[] {
  const key = getRecentVisitKey(visit);
  return [visit, ...visits.filter((item) => getRecentVisitKey(item) !== key)].slice(
    0,
    MAX_RECENT_VISITS,
  );
}

function isRecentVisit(value: unknown): value is RecentVisit {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const visit = value as Record<string, unknown>;
  if (visit.kind === 'page') {
    return typeof visit.page === 'string';
  }
  return (
    (visit.kind === 'site' || visit.kind === 'upstream' || visit.kind === 'user') &&
    typeof visit.id === 'number' &&
    Number.isInteger(visit.id)
  );
}

/** 从 localStorage 读到的内容。格式不对的丢掉 */
export function parseRecentVisits(raw: string | null): RecentVisit[] {
  if (raw === null) {
    return [];
  }
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.filter(isRecentVisit).slice(0, MAX_RECENT_VISITS) : [];
  } catch {
    return [];
  }
}

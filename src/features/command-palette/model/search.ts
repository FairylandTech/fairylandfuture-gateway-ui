/** 后端的上限。去掉首尾空格后计算 */
export const MAX_SEARCH_LENGTH = 253;

/** 每个类别最多返回的数量。接口对三个类别用同一个值 */
export const SEARCH_LIMIT = 8;

export interface SiteSearchHit {
  id: number;
  name: string;
  externalRef: string | null;
  /** 站点全部域名的数量 */
  domainCount: number;
  /** 第一个包含关键字的域名。只有名称或外部标识匹配时为 null */
  matchedDomain: string | null;
  matchedDomainCount: number;
}

export interface UpstreamSearchHit {
  id: number;
  name: string;
  targets: string[];
}

export interface UserSearchHit {
  id: number;
  name: string;
  role: 'ADMIN' | 'USER';
  isEnabled: boolean;
}

export interface SearchGroup<T> {
  /** 后端已经排好序:完全相同、开头相同、包含 */
  items: T[];
  /** 还有更多没有返回。接口不提供总数 */
  hasMore: boolean;
}

export interface SearchResults {
  sites: SearchGroup<SiteSearchHit>;
  upstreams: SearchGroup<UpstreamSearchHit>;
  /** 普通用户不能搜索用户 */
  users: SearchGroup<UserSearchHit> | null;
}

/** 关键字为空或太长时后端返回 422,不请求 */
export function isSearchable(normalizedQuery: string): boolean {
  return normalizedQuery !== '' && normalizedQuery.length <= MAX_SEARCH_LENGTH;
}

/** 只有域名包含关键字。这时直接打开域名页,名称也匹配时打开概览 */
export function isFoundByDomainOnly(hit: SiteSearchHit, normalizedQuery: string): boolean {
  return (
    hit.matchedDomain !== null &&
    !`${hit.name}\n${hit.externalRef ?? ''}`.toLowerCase().includes(normalizedQuery)
  );
}

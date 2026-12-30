import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import {
  SEARCH_LIMIT,
  type SearchGroup,
  type SearchResults,
  type SiteSearchHit,
  type UpstreamSearchHit,
  type UserSearchHit,
} from '../model/search';

function toSiteHit(response: ApiSchemas['SiteHit']): SiteSearchHit {
  return {
    id: requireField(response.id, 'sites.id'),
    name: requireField(response.name, 'sites.name'),
    externalRef: response.externalRef ?? null,
    domainCount: response.domainCount ?? 0,
    matchedDomain: response.matchedDomain ?? null,
    matchedDomainCount: response.matchedDomainCount ?? 0,
  };
}

function toUpstreamHit(response: ApiSchemas['UpstreamHit']): UpstreamSearchHit {
  return {
    id: requireField(response.id, 'upstreams.id'),
    name: requireField(response.name, 'upstreams.name'),
    targets: response.targets ?? [],
  };
}

function toUserHit(response: ApiSchemas['UserResponse']): UserSearchHit {
  return {
    id: requireField(response.id, 'users.id'),
    name: requireField(response.name, 'users.name'),
    role: requireField(response.role, 'users.role'),
    isEnabled: requireField(response.enabled, 'users.enabled'),
  };
}

function toGroup<Response, Hit>(
  response: { items?: Response[]; hasMore?: boolean } | undefined,
  toHit: (item: Response) => Hit,
): SearchGroup<Hit> {
  return { items: (response?.items ?? []).map(toHit), hasMore: response?.hasMore ?? false };
}

/** 同时搜索站点、后端和用户。关键字不能为空 */
export async function searchAll(query: string, signal?: AbortSignal): Promise<SearchResults> {
  // 普通用户的 users 是 null,生成的类型里没有写
  const response = await apiRequest<
    Omit<ApiSchemas['SearchResponse'], 'users'> & { users?: ApiSchemas['UserHits'] | null }
  >('/search', { query: { q: query, limit: SEARCH_LIMIT }, signal });
  return {
    sites: toGroup(response.sites, toSiteHit),
    upstreams: toGroup(response.upstreams, toUpstreamHit),
    users: response.users ? toGroup(response.users, toUserHit) : null,
  };
}

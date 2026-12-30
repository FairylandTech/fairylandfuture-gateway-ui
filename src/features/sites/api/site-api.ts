import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { DomainBindResult } from '../model/domain-bind';
import type {
  NewSiteInput,
  RateLimit,
  Site,
  SiteInput,
  SiteRule,
  SiteRuleInput,
} from '../model/site';

type RuleResponse = ApiSchemas['RuleResponse'];
type RuleRequest = ApiSchemas['RuleRequest'];

function toRateLimit(response: ApiSchemas['RateLimitPayload'] | undefined): RateLimit | null {
  if (!response) {
    return null;
  }
  return {
    second: response.second ?? null,
    minute: response.minute ?? null,
    hour: response.hour ?? null,
  };
}

function toRule(response: RuleResponse): SiteRule {
  const ruleId = requireField(response.ruleId, 'rules.ruleId');
  const path = requireField(response.path, 'rules.path');
  const rateLimit = toRateLimit(response.rateLimit);
  if (requireField(response.type, 'rules.type') === 'PROXY') {
    return {
      ruleId,
      type: 'PROXY',
      path,
      upstream: requireField(response.upstream, 'rules.upstream'),
      websocket: response.websocket ?? false,
      requireKey: response.requireKey ?? false,
      readTimeout: response.readTimeout ?? null,
      rateLimit,
    };
  }
  return {
    ruleId,
    type: 'STATIC',
    path,
    spaFallback: response.spaFallback ?? false,
    stripPrefix: response.stripPrefix ?? true,
    rateLimit,
  };
}

export function toSite(response: ApiSchemas['SiteResponse']): Site {
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    owner: requireField(response.owner, 'owner'),
    domains: response.domains ?? [],
    forceHttps: response.forceHttps ?? true,
    ipAllow: response.ipAllow ?? [],
    ipDeny: response.ipDeny ?? [],
    rules: (response.rules ?? []).map(toRule),
    currentRelease: response.currentRelease ?? null,
    externalRef: response.externalRef ?? null,
    createdAt: requireField(response.createdAt, 'createdAt'),
    updatedAt: requireField(response.updatedAt, 'updatedAt'),
  };
}

/**
 * 只传当前类型用得到的字段:PROXY 不能带 spaFallback、stripPrefix,STATIC 不能带 upstream 等。
 * 旧的访问控制字段(requireKey、rateLimit)不能出现,传 false 也不行:网关按有没有传来判断。
 */
function toRuleRequest(rule: SiteRuleInput): RuleRequest {
  const request: RuleRequest =
    rule.type === 'PROXY'
      ? { path: rule.path, type: 'PROXY', upstream: rule.upstream, websocket: rule.websocket }
      : {
          path: rule.path,
          type: 'STATIC',
          spaFallback: rule.spaFallback,
          stripPrefix: rule.stripPrefix,
        };
  if (rule.type === 'PROXY' && rule.readTimeout !== null) {
    request.readTimeout = rule.readTimeout;
  }
  if (rule.ruleId !== undefined) {
    request.ruleId = rule.ruleId;
  } else {
    // 没有选择插件时也要写明:同一次修改删除了有插件的规则时,网关靠它确认这是新规则,不是忘了带编号
    request.initialPlugins = rule.initialPlugins;
  }
  return request;
}

function toBaseRequest(input: SiteInput): ApiSchemas['SiteRequest'] {
  const request: ApiSchemas['SiteRequest'] = {
    name: input.name,
    domains: input.domains,
    forceHttps: input.forceHttps,
    rules: input.rules.map(toRuleRequest),
  };
  if (input.owner !== undefined) {
    request.owner = input.owner;
  }
  if (input.externalRef !== undefined) {
    request.externalRef = input.externalRef;
  }
  return request;
}

export function toCreateRequest(input: NewSiteInput): ApiSchemas['SiteRequest'] {
  return { ...toBaseRequest(input), initialPlugins: input.initialPlugins };
}

/** 站点和原有规则的插件保持不变,只为新增的规则保存 initialPlugins */
export function toUpdateRequest(input: SiteInput): ApiSchemas['SiteRequest'] {
  return { ...toBaseRequest(input), preservePlugins: true };
}

function sitePath(siteId: number): string {
  return `/sites/${String(siteId)}`;
}

/** 全部站点,每个站点带全部域名。没有分页和搜索参数 */
export async function listSites(signal?: AbortSignal): Promise<Site[]> {
  const response = await apiRequest<ApiSchemas['SiteResponse'][]>('/sites', { signal });
  return response.map(toSite);
}

export async function getSite(siteId: number, signal?: AbortSignal): Promise<Site> {
  return toSite(await apiRequest<ApiSchemas['SiteResponse']>(sitePath(siteId), { signal }));
}

export async function createSite(input: NewSiteInput): Promise<Site> {
  return toSite(
    await apiRequest<ApiSchemas['SiteResponse']>('/sites', {
      method: 'POST',
      body: toCreateRequest(input),
    }),
  );
}

/** 要提交全部内容 */
export async function updateSite(siteId: number, input: SiteInput): Promise<Site> {
  return toSite(
    await apiRequest<ApiSchemas['SiteResponse']>(sitePath(siteId), {
      method: 'PUT',
      body: toUpdateRequest(input),
    }),
  );
}

export async function deleteSite(siteId: number): Promise<void> {
  await apiRequest<undefined>(sitePath(siteId), { method: 'DELETE' });
}

/** 增加域名,单次最多 1000 个。逐个返回结果,有的域名不能使用时其他的仍然会增加 */
export async function addDomains(
  siteId: number,
  domains: readonly string[],
): Promise<DomainBindResult[]> {
  const response = await apiRequest<ApiSchemas['DomainBindResponse'][]>(
    `${sitePath(siteId)}/domains`,
    {
      method: 'POST',
      body: { domains: [...domains] } satisfies ApiSchemas['AddDomainsRequest'],
    },
  );
  return response.map((result) => ({
    input: result.input ?? '',
    domain: result.domain ?? null,
    status: requireField(result.status, 'status'),
  }));
}

/** 移除一个域名。已经移除过时也成功 */
export async function removeDomain(siteId: number, domain: string): Promise<void> {
  await apiRequest<undefined>(`${sitePath(siteId)}/domains/${encodeURIComponent(domain)}`, {
    method: 'DELETE',
  });
}

/** 把域名移到另一个站点,单次最多 1000 个。只要有一个不属于本站点,就全部不移动 */
export async function moveDomains(
  siteId: number,
  targetSiteId: number,
  domains: readonly string[],
): Promise<Site> {
  return toSite(
    await apiRequest<ApiSchemas['SiteResponse']>(`${sitePath(siteId)}/domains/move`, {
      method: 'POST',
      body: { targetSiteId, domains: [...domains] } satisfies ApiSchemas['MoveDomainsRequest'],
    }),
  );
}

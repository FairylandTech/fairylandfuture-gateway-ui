export type RuleType = 'PROXY' | 'STATIC';

/** 每秒、每分钟、每小时最多的请求数。为 null 的不限制,至少有一个不为 null */
export interface RateLimit {
  second: number | null;
  minute: number | null;
  hour: number | null;
}

interface RuleBase {
  /** 匹配的路径前缀 */
  path: string;
  /** 不限流时为 null */
  rateLimit: RateLimit | null;
}

export interface ProxyRule extends RuleBase {
  type: 'PROXY';
  /** 后端的名称 */
  upstream: string;
  websocket: boolean;
  /** 访问时必须用请求头 X-API-Key 带上访问密钥 */
  requireKey: boolean;
  /** 读超时(秒),没有设置时为 null:默认 60,WebSocket 为 3600 */
  readTimeout: number | null;
}

export interface StaticRule extends RuleBase {
  type: 'STATIC';
  /** 找不到文件时返回 index.html */
  spaFallback: boolean;
  /** 查找文件前先去掉 path */
  stripPrefix: boolean;
}

export type SiteRule = ProxyRule | StaticRule;

export interface Site {
  id: number;
  name: string;
  /** 所有者的用户名 */
  owner: string;
  /** 域名,国际化域名是 punycode */
  domains: string[];
  forceHttps: boolean;
  ipAllow: string[];
  ipDeny: string[];
  rules: SiteRule[];
  /** 正在使用的版本号,没有发布过时为 null */
  currentRelease: number | null;
  externalRef: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * 新建或修改站点提交的内容。PUT 要提交全部内容:没有传的访问控制会被取消,没有传的 readTimeout 会恢复默认值。
 * owner、externalRef 为 undefined 时不传,表示保持不变;externalRef 为空字符串表示取消。
 */
export interface SiteInput {
  name: string;
  domains: string[];
  forceHttps: boolean;
  ipAllow: string[];
  ipDeny: string[];
  rules: SiteRule[];
  owner?: string;
  externalRef?: string;
}

/** 一个站点最多 50 条规则 */
export const MAX_RULES = 50;
/** 每个 IP 名单最多 200 个 */
export const MAX_IP_ENTRIES = 200;
export const MAX_SITE_NAME_LENGTH = 100;
export const MAX_EXTERNAL_REF_LENGTH = 100;
/** 增加和移动域名单次最多 1000 个,超过时分批提交 */
export const MAX_DOMAINS_PER_REQUEST = 1000;
/** 单个站点默认最多的域名数。网关可以调大(SITE_MAX_DOMAINS,最大 10000),前端不知道实际的值 */
export const DEFAULT_SITE_MAX_DOMAINS = 1000;

export function hasStaticRule(site: Pick<Site, 'rules'>): boolean {
  return site.rules.some((rule) => rule.type === 'STATIC');
}

/** 站点设置了任何访问控制:IP 名单、访问密钥或限流 */
export function hasAccessControl(site: Pick<Site, 'ipAllow' | 'ipDeny' | 'rules'>): boolean {
  return (
    site.ipAllow.length > 0 ||
    site.ipDeny.length > 0 ||
    site.rules.some((rule) => rule.rateLimit !== null || (rule.type === 'PROXY' && rule.requireKey))
  );
}

export interface RuleSummary {
  proxyCount: number;
  staticCount: number;
  keyRequiredCount: number;
  rateLimitedCount: number;
}

export function summarizeRules(rules: readonly SiteRule[]): RuleSummary {
  let proxyCount = 0;
  let staticCount = 0;
  let keyRequiredCount = 0;
  let rateLimitedCount = 0;
  for (const rule of rules) {
    if (rule.type === 'PROXY') {
      proxyCount += 1;
      if (rule.requireKey) {
        keyRequiredCount += 1;
      }
    } else {
      staticCount += 1;
    }
    if (rule.rateLimit) {
      rateLimitedCount += 1;
    }
  }
  return { proxyCount, staticCount, keyRequiredCount, rateLimitedCount };
}

/** 每个后端被哪些站点使用:后端名称 → 站点名称 */
export function buildUpstreamUsage(
  sites: readonly Pick<Site, 'name' | 'rules'>[],
): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  for (const site of sites) {
    const upstreams = new Set(
      site.rules.flatMap((rule) => (rule.type === 'PROXY' ? [rule.upstream] : [])),
    );
    for (const upstream of upstreams) {
      usage.set(upstream, [...(usage.get(upstream) ?? []), site.name]);
    }
  }
  return usage;
}

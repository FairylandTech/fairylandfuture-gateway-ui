export type RuleType = 'PROXY' | 'STATIC';

/** 每秒、每分钟、每小时最多的请求数。为 null 的不限制,至少有一个不为 null */
export interface RateLimit {
  second: number | null;
  minute: number | null;
  hour: number | null;
}

/** 转发到后端的规则,自己的设置 */
export interface ProxyRuleSettings {
  type: 'PROXY';
  /** 匹配的路径前缀 */
  path: string;
  /** 后端的名称 */
  upstream: string;
  websocket: boolean;
  /** 读超时(秒),没有设置时为 null:默认 60,WebSocket 为 3600 */
  readTimeout: number | null;
}

/** 静态文件的规则,自己的设置 */
export interface StaticRuleSettings {
  type: 'STATIC';
  path: string;
  /** 找不到文件时返回 index.html */
  spaFallback: boolean;
  /** 查找文件前先去掉 path */
  stripPrefix: boolean;
}

export type RuleSettings = ProxyRuleSettings | StaticRuleSettings;

/**
 * 接口返回的规则。
 * requireKey 和 rateLimit 只反映规则这一层的覆盖,继承来的和禁用的都看不出来。它们只读,修改用插件接口。
 */
export type SiteRule = (
  | (ProxyRuleSettings & {
      /** 访问时必须用请求头 X-API-Key 带上访问密钥 */
      requireKey: boolean;
    })
  | StaticRuleSettings
) & {
  /** 规则的编号,由网关分配,改路径、调顺序时不变 */
  ruleId: number;
  /** 没有覆盖时为 null */
  rateLimit: RateLimit | null;
};

/** 与站点一起提交的插件,以插件名为键。没有列出的继承上级 */
export type SiteInitialPlugins = Record<
  string,
  { mode: 'OVERRIDE'; config: Record<string, unknown> } | { mode: 'DISABLED' }
>;

/**
 * 提交的规则。原有的规则要带上编号:不带的规则改了路径就会变成新规则,原来的插件设置随旧规则删除。
 * 新增的规则没有编号,插件在同一次请求里提交,新路径第一次生效时就带着保护。
 */
export type SiteRuleInput = RuleSettings &
  ({ ruleId: number } | { ruleId?: undefined; initialPlugins: SiteInitialPlugins });

export interface Site {
  id: number;
  name: string;
  /** 所有者的用户名 */
  owner: string;
  /** 域名,国际化域名是 punycode */
  domains: string[];
  forceHttps: boolean;
  /** 站点这一层的 IP 名单覆盖。继承来的和禁用的显示为空。只读,修改用插件接口 */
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
 * 修改站点提交的内容。PUT 要提交全部内容:没有传的 readTimeout 会恢复默认值。插件设置保持不变。
 * owner、externalRef 为 undefined 时不传,表示保持不变;externalRef 为空字符串表示取消。
 */
export interface SiteInput {
  name: string;
  domains: string[];
  forceHttps: boolean;
  rules: SiteRuleInput[];
  owner?: string;
  externalRef?: string;
}

/** 新建站点提交的内容。站点和每条规则的插件一起保存、一起下发 */
export interface NewSiteInput extends SiteInput {
  initialPlugins: SiteInitialPlugins;
}

/** 一个站点最多 50 条规则 */
export const MAX_RULES = 50;
export const MAX_SITE_NAME_LENGTH = 100;
export const MAX_EXTERNAL_REF_LENGTH = 100;
/** 增加和移动域名单次最多 1000 个,超过时分批提交 */
export const MAX_DOMAINS_PER_REQUEST = 1000;
/** 单个站点默认最多的域名数。网关可以调大(SITE_MAX_DOMAINS,最大 10000),前端不知道实际的值 */
export const DEFAULT_SITE_MAX_DOMAINS = 1000;

export function hasStaticRule(site: Pick<Site, 'rules'>): boolean {
  return site.rules.some((rule) => rule.type === 'STATIC');
}

/** 站点自己设置了 IP 名单,或者有规则自己设置了访问密钥或限流。看不到继承来的和其他插件 */
export function hasAccessControl(site: Pick<Site, 'ipAllow' | 'ipDeny' | 'rules'>): boolean {
  return (
    site.ipAllow.length > 0 ||
    site.ipDeny.length > 0 ||
    site.rules.some((rule) => rule.rateLimit !== null || (rule.type === 'PROXY' && rule.requireKey))
  );
}

/**
 * 站点的规则在打开表单之后是否增加或删除过。PUT 会删除没有列出的规则,连同它们的插件设置,
 * 所以有增减时不能直接用表单里的内容覆盖。
 */
export function hasRuleSetChanged(
  latest: readonly Pick<SiteRule, 'ruleId'>[],
  loadedRuleIds: readonly number[],
): boolean {
  const latestIds = new Set(latest.map((rule) => rule.ruleId));
  return (
    latestIds.size !== loadedRuleIds.length ||
    loadedRuleIds.some((ruleId) => !latestIds.has(ruleId))
  );
}

/** 保存规则时发现规则已经被别人增加或删除 */
export class SiteRulesChangedError extends Error {
  constructor() {
    super('site rules changed');
    this.name = 'SiteRulesChangedError';
  }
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

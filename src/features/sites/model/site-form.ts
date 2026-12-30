import { parseDomainLines } from './domain-name';
import { parseIpLines } from '@/shared/lib/ip-address';
import type { RateLimit, RuleType, Site, SiteInput, SiteRuleInput } from './site';

/** 表单里的一条规则。两种类型的字段都在,提交时只取当前类型用得到的 */
export interface RuleFormValues {
  /** 规则的编号。新增的规则没有。表单里要登记成隐藏字段,否则提交时会丢失 */
  ruleId?: number;
  path: string;
  type: RuleType;
  upstream?: string;
  websocket: boolean;
  requireKey: boolean;
  /** 空表示使用默认值 */
  readTimeout?: number | null;
  spaFallback: boolean;
  stripPrefix: boolean;
  hasRateLimit: boolean;
  rateLimit?: {
    second?: number | null;
    minute?: number | null;
    hour?: number | null;
  };
}

export interface AccessFormValues {
  /** IP 白名单,一行一个 */
  ipAllowText: string;
  /** IP 黑名单,一行一个 */
  ipDenyText: string;
}

export interface RulesFormValues extends AccessFormValues {
  rules: RuleFormValues[];
}

export interface SiteBasicsFormValues {
  name: string;
  externalRef: string;
  /** 只有管理员能选别人 */
  owner?: string;
  forceHttps: boolean;
}

export interface NewSiteFormValues extends SiteBasicsFormValues, RulesFormValues {
  /** 域名,一行一个。只在新建时出现,修改时在“域名与证书”里管理 */
  domainsText: string;
}

export function createEmptyRule(path = '/'): RuleFormValues {
  return {
    path,
    type: 'PROXY',
    websocket: false,
    requireKey: false,
    readTimeout: null,
    spaFallback: false,
    // 新的静态规则默认去掉路径前缀,与后端一致
    stripPrefix: true,
    hasRateLimit: false,
    rateLimit: {},
  };
}

export function ruleToFormValues(rule: SiteRuleInput): RuleFormValues {
  const base = { ...createEmptyRule(rule.path), ruleId: rule.ruleId };
  const rateLimit = rule.rateLimit ?? undefined;
  if (rule.type === 'PROXY') {
    return {
      ...base,
      type: 'PROXY',
      upstream: rule.upstream,
      websocket: rule.websocket,
      requireKey: rule.requireKey,
      readTimeout: rule.readTimeout,
      hasRateLimit: rateLimit !== undefined,
      rateLimit: rateLimit ?? {},
    };
  }
  return {
    ...base,
    type: 'STATIC',
    spaFallback: rule.spaFallback,
    stripPrefix: rule.stripPrefix,
    hasRateLimit: rateLimit !== undefined,
    rateLimit: rateLimit ?? {},
  };
}

function toNullableNumber(value: number | null | undefined): number | null {
  return value === undefined || value === null || Number.isNaN(value) ? null : value;
}

export function formValuesToRateLimit(values: RuleFormValues): RateLimit | null {
  if (!values.hasRateLimit) {
    return null;
  }
  return {
    second: toNullableNumber(values.rateLimit?.second),
    minute: toNullableNumber(values.rateLimit?.minute),
    hour: toNullableNumber(values.rateLimit?.hour),
  };
}

export function formValuesToRule(values: RuleFormValues): SiteRuleInput {
  const path = values.path.trim();
  const rateLimit = formValuesToRateLimit(values);
  if (values.type === 'PROXY') {
    return {
      ruleId: values.ruleId,
      type: 'PROXY',
      path,
      upstream: values.upstream ?? '',
      websocket: values.websocket,
      requireKey: values.requireKey,
      readTimeout: toNullableNumber(values.readTimeout),
      rateLimit,
    };
  }
  return {
    ruleId: values.ruleId,
    type: 'STATIC',
    path,
    spaFallback: values.spaFallback,
    stripPrefix: values.stripPrefix,
    rateLimit,
  };
}

export function siteToRulesFormValues(site: Site): RulesFormValues {
  return {
    rules: site.rules.map(ruleToFormValues),
    ipAllowText: site.ipAllow.join('\n'),
    ipDenyText: site.ipDeny.join('\n'),
  };
}

export function createNewSiteFormValues(owner?: string): NewSiteFormValues {
  return {
    name: '',
    externalRef: '',
    owner,
    forceHttps: true,
    domainsText: '',
    rules: [createEmptyRule()],
    ipAllowText: '',
    ipDenyText: '',
  };
}

/** 新建站点:重复的域名在提交时忽略 */
export function buildNewSiteInput(
  values: NewSiteFormValues,
  { canChooseOwner }: { canChooseOwner: boolean },
): SiteInput {
  const externalRef = values.externalRef.trim();
  return {
    name: values.name.trim(),
    domains: parseDomainLines(values.domainsText).domains,
    forceHttps: values.forceHttps,
    ipAllow: parseIpLines(values.ipAllowText).entries,
    ipDeny: parseIpLines(values.ipDenyText).entries,
    rules: values.rules.map(formValuesToRule),
    owner: canChooseOwner && values.owner ? values.owner : undefined,
    externalRef: externalRef === '' ? undefined : externalRef,
  };
}

/**
 * PUT 要提交全部内容。用保存前重新读取的站点补齐表单里没有的部分:
 * 域名用最新的值(PUT 里没有列出的域名会被移除),规则保留编号、读超时、限流和去掉前缀的设置。
 * owner 和 externalRef 不传,保持不变。
 */
function baseUpdateInput(latest: Site): SiteInput {
  return {
    name: latest.name,
    domains: latest.domains,
    forceHttps: latest.forceHttps,
    ipAllow: latest.ipAllow,
    ipDeny: latest.ipDeny,
    rules: latest.rules,
  };
}

/** 保存规则与访问控制 */
export function buildRulesUpdateInput(latest: Site, values: RulesFormValues): SiteInput {
  return {
    ...baseUpdateInput(latest),
    ipAllow: parseIpLines(values.ipAllowText).entries,
    ipDeny: parseIpLines(values.ipDenyText).entries,
    rules: values.rules.map(formValuesToRule),
  };
}

/** 保存名称、外部标识和 HTTPS 跳转。外部标识为空字符串表示取消 */
export function buildSettingsUpdateInput(
  latest: Site,
  values: Pick<SiteBasicsFormValues, 'name' | 'externalRef' | 'forceHttps'>,
): SiteInput {
  return {
    ...baseUpdateInput(latest),
    name: values.name.trim(),
    forceHttps: values.forceHttps,
    externalRef: values.externalRef.trim(),
  };
}

/** 转交所有者(管理员) */
export function buildTransferInput(latest: Site, owner: string): SiteInput {
  return { ...baseUpdateInput(latest), owner };
}

/** PUT 的 domains 不能为空,而站点的域名可以被全部移除。这时要先增加域名再修改设置 */
export function canUpdateSite(site: Pick<Site, 'domains'>): boolean {
  return site.domains.length > 0;
}

import { parseDomainLines } from './domain-name';
import type {
  NewSiteInput,
  RuleSettings,
  RuleType,
  Site,
  SiteInitialPlugins,
  SiteInput,
  SiteRule,
  SiteRuleInput,
} from './site';

/** 表单里的一条规则。两种类型的字段都在,提交时只取当前类型用得到的 */
export interface RuleFormValues {
  /** 规则的编号。新增的规则没有。表单里要登记成隐藏字段,否则提交时会丢失 */
  ruleId?: number;
  path: string;
  type: RuleType;
  upstream?: string;
  websocket: boolean;
  /** 空表示使用默认值 */
  readTimeout?: number | null;
  spaFallback: boolean;
  stripPrefix: boolean;
  /** 新增的规则一起设置的插件,由插件模块的表单填写和转换 */
  initialPlugins?: unknown;
}

export interface RulesFormValues {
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
  /** 整个站点的插件 */
  initialPlugins?: unknown;
}

/** 把插件模块的表单值转换成提交的内容。ruleType 不传时是站点这一层 */
export type BuildInitialPlugins = (value: unknown, ruleType?: RuleType) => SiteInitialPlugins;

export function createEmptyRule(path = '/'): RuleFormValues {
  return {
    path,
    type: 'PROXY',
    websocket: false,
    readTimeout: null,
    spaFallback: false,
    // 新的静态规则默认去掉路径前缀,与后端一致
    stripPrefix: true,
  };
}

export function ruleToFormValues(rule: SiteRule): RuleFormValues {
  const base = { ...createEmptyRule(rule.path), ruleId: rule.ruleId };
  return rule.type === 'PROXY'
    ? {
        ...base,
        type: 'PROXY',
        upstream: rule.upstream,
        websocket: rule.websocket,
        readTimeout: rule.readTimeout,
      }
    : { ...base, type: 'STATIC', spaFallback: rule.spaFallback, stripPrefix: rule.stripPrefix };
}

function toNullableNumber(value: number | null | undefined): number | null {
  return value === undefined || value === null || Number.isNaN(value) ? null : value;
}

function formValuesToSettings(values: RuleFormValues): RuleSettings {
  const path = values.path.trim();
  return values.type === 'PROXY'
    ? {
        type: 'PROXY',
        path,
        upstream: values.upstream ?? '',
        websocket: values.websocket,
        readTimeout: toNullableNumber(values.readTimeout),
      }
    : {
        type: 'STATIC',
        path,
        spaFallback: values.spaFallback,
        stripPrefix: values.stripPrefix,
      };
}

export function formValuesToRule(
  values: RuleFormValues,
  buildInitialPlugins: BuildInitialPlugins,
): SiteRuleInput {
  const settings = formValuesToSettings(values);
  return values.ruleId === undefined
    ? { ...settings, initialPlugins: buildInitialPlugins(values.initialPlugins, values.type) }
    : { ...settings, ruleId: values.ruleId };
}

/** 原样提交一条规则。访问控制的只读字段不能提交:它们与新的方式混用时,网关会拒绝 */
function toRuleInput(rule: SiteRule): SiteRuleInput {
  return rule.type === 'PROXY'
    ? {
        ruleId: rule.ruleId,
        type: 'PROXY',
        path: rule.path,
        upstream: rule.upstream,
        websocket: rule.websocket,
        readTimeout: rule.readTimeout,
      }
    : {
        ruleId: rule.ruleId,
        type: 'STATIC',
        path: rule.path,
        spaFallback: rule.spaFallback,
        stripPrefix: rule.stripPrefix,
      };
}

export function siteToRulesFormValues(site: Site): RulesFormValues {
  return {
    rules: site.rules.map(ruleToFormValues),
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
    initialPlugins: [],
  };
}

/** 新建站点:重复的域名在提交时忽略 */
export function buildNewSiteInput(
  values: NewSiteFormValues,
  {
    canChooseOwner,
    buildInitialPlugins,
  }: { canChooseOwner: boolean; buildInitialPlugins: BuildInitialPlugins },
): NewSiteInput {
  const externalRef = values.externalRef.trim();
  return {
    name: values.name.trim(),
    domains: parseDomainLines(values.domainsText).domains,
    forceHttps: values.forceHttps,
    initialPlugins: buildInitialPlugins(values.initialPlugins),
    rules: values.rules.map((rule) => formValuesToRule(rule, buildInitialPlugins)),
    owner: canChooseOwner && values.owner ? values.owner : undefined,
    externalRef: externalRef === '' ? undefined : externalRef,
  };
}

/**
 * PUT 要提交全部内容。用保存前重新读取的站点补齐表单里没有的部分:
 * 域名用最新的值(PUT 里没有列出的域名会被移除),规则保留编号、读超时和去掉前缀的设置。
 * 插件设置不在这里提交,网关保持不变。
 * owner 和 externalRef 不传,保持不变。
 */
function baseUpdateInput(latest: Site): SiteInput {
  return {
    name: latest.name,
    domains: latest.domains,
    forceHttps: latest.forceHttps,
    rules: latest.rules.map(toRuleInput),
  };
}

/** 保存规则。新增的规则一起提交它的插件 */
export function buildRulesUpdateInput(
  latest: Site,
  values: RulesFormValues,
  buildInitialPlugins: BuildInitialPlugins,
): SiteInput {
  return {
    ...baseUpdateInput(latest),
    rules: values.rules.map((rule) => formValuesToRule(rule, buildInitialPlugins)),
  };
}

/**
 * 新增的规则里,哪些用了刚删除的规则的路径。返回它们在表单里的序号。
 * 网关按路径把它们认作原来的规则:原来的插件设置会留下,一起提交的插件会被拒绝。
 */
export function findReusedPaths(
  rules: readonly RuleFormValues[],
  loadedRules: readonly Pick<SiteRule, 'ruleId' | 'path'>[],
): number[] {
  const removedPaths = new Set(
    loadedRules
      .filter((loaded) => !rules.some((rule) => rule.ruleId === loaded.ruleId))
      .map((loaded) => loaded.path),
  );
  return rules.flatMap((rule, index) =>
    rule.ruleId === undefined && removedPaths.has(rule.path.trim()) ? [index] : [],
  );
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

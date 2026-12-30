/** 某一层对一个插件的选择。INHERIT 就是没有设置 */
export type PluginMode = 'INHERIT' | 'OVERRIDE' | 'DISABLED';

/** 可以设置插件的层级。规则继承站点,站点继承全局 */
export type PluginLevel = 'GLOBAL' | 'SITE' | 'RULE';

/** 生效的配置来自哪一层。各层都没有设置时是 NONE */
export type PluginSource = 'NONE' | PluginLevel;

export type PluginRuleType = 'PROXY' | 'STATIC';

/** 设置在哪里 */
export type PluginScope =
  | { level: 'GLOBAL' }
  | { level: 'SITE'; siteId: number }
  | { level: 'RULE'; siteId: number; ruleId: number };

/** 插件的配置,字段由插件定义 */
export type PluginConfig = Record<string, unknown>;

export type PluginFieldType = 'INTEGER' | 'BOOLEAN' | 'ENUM' | 'STRING_LIST' | 'ENUM_LIST';

export interface PluginField {
  name: string;
  type: PluginFieldType;
  /** 后端的说明,只有中文。不认识的插件才显示 */
  description: string;
  isRequired: boolean;
  /** 只用来填写空表单,不表示已经启用 */
  defaultValue: unknown;
  minimum: number | null;
  maximum: number | null;
  maxItems: number | null;
  options: string[];
}

export interface PluginDefinition {
  /** 例如 rate-limiting,也是接口路径里的名称 */
  name: string;
  /** 后端的名称和说明,只有中文。不认识的插件才显示 */
  title: string;
  description: string;
  /** 当前用户可以设置的层级 */
  levels: PluginLevel[];
  /** 适用的规则类型 */
  ruleTypes: PluginRuleType[];
  fields: PluginField[];
}

/** 某一层对一个插件的显式设置 */
export interface PluginSetting {
  name: string;
  mode: Exclude<PluginMode, 'INHERIT'>;
  /** 禁用时为 null */
  config: PluginConfig | null;
  /** 强制下级使用这份配置,只有全局可能为 true */
  isEnforced: boolean;
  /** 被全局强制的设置覆盖,现在不起作用。解除强制后恢复 */
  isOverriddenByEnforced: boolean;
  /** 只用于 ip-restriction:全局黑名单是强制的,本层禁用也不能去掉它 */
  isGlobalDenyEnforced: boolean;
  updatedAt: string | null;
}

/**
 * 最终结果的来源。ip-restriction 的两个名单分别继承,各有来源;其他插件只有一个。
 */
export type EffectiveOrigin =
  | { kind: 'single'; source: PluginSource; isEnforced: boolean }
  | {
      kind: 'ipLists';
      allow: PluginSource;
      /** 提供了黑名单地址的层级,按合并的顺序 */
      deny: PluginSource[];
      isDenyEnforced: boolean;
      /** 参与计算的全局黑名单条数。普通用户看不到地址,只能看到条数 */
      globalDenyCount: number;
    };

/** 一个插件对一条规则最终生效的结果 */
export interface EffectivePlugin {
  name: string;
  /** 规则自己的选择 */
  mode: PluginMode;
  isEnabled: boolean;
  /** 没有启用时为 null */
  config: PluginConfig | null;
  origin: EffectiveOrigin;
}

/** 限流按什么计数:访问密钥或访客 IP。不限流时为 null */
export type RateLimitBy = 'KEY' | 'IP' | null;

export interface EffectivePlugins {
  ruleId: number;
  path: string;
  type: PluginRuleType;
  /** 只有适用于这条规则的插件 */
  plugins: EffectivePlugin[];
  rateLimitBy: RateLimitBy;
}

/** 变化对访客的影响 */
export type ChangeImpact = 'RELAXED' | 'REVIEW' | 'TIGHTENED' | 'CHANGED';

export interface PluginChange {
  name: string;
  impact: ChangeImpact;
  before: EffectivePlugin;
  after: EffectivePlugin;
}

export interface RuleChange {
  siteId: number;
  siteName: string;
  ruleId: number;
  path: string;
  plugins: PluginChange[];
  rateLimitByBefore: RateLimitBy;
  rateLimitByAfter: RateLimitBy;
  /** 用 HTTP 访问已有证书的域名得到的状态码:426 或 308。不强制 HTTPS 时为 null */
  httpRedirectStatusBefore: number | null;
  httpRedirectStatusAfter: number | null;
}

export interface PluginPreview {
  affectedSiteCount: number;
  affectedRuleCount: number;
  /** 限制被放宽的规则数,包括没有列在 changes 里的 */
  relaxedRuleCount: number;
  /** 不能自动判断、要人工核对的规则数,包括没有列在 changes 里的 */
  reviewRuleCount: number;
  /** changes 最多 20 条,没有列全时为 true */
  isTruncated: boolean;
  changes: RuleChange[];
}

/** 保存一层的设置 */
export type PluginSettingInput =
  { mode: 'OVERRIDE'; config: PluginConfig; isEnforced?: boolean } | { mode: 'DISABLED' };

/** 预览时还可以模拟恢复继承 */
export type PluginPreviewInput = PluginSettingInput | { mode: 'INHERIT' };

export const IP_RESTRICTION = 'ip-restriction';
export const KEY_AUTH = 'key-auth';
export const RATE_LIMITING = 'rate-limiting';
export const CORS = 'cors';
export const REQUEST_SIZE_LIMITING = 'request-size-limiting';

export function canSetAt(definition: PluginDefinition, level: PluginLevel): boolean {
  return definition.levels.includes(level);
}

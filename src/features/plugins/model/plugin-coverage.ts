import {
  KEY_AUTH,
  type EffectivePlugin,
  type EffectivePlugins,
  type PluginConfig,
  type PluginLevel,
} from './plugin';
import { readList } from './plugin-form';

const LEVELS: readonly PluginLevel[] = ['GLOBAL', 'SITE', 'RULE'];

/** 一个插件在站点的各条规则上最终生效的情况 */
export interface PluginCoverage {
  name: string;
  /** 站点的规则总数,包括不适用这个插件的 */
  ruleCount: number;
  /** 最终启用的规则数 */
  enabledCount: number;
  /** 启用的规则,配置来自哪些层级 */
  sources: PluginLevel[];
  /** 启用的规则配置都相同时的配置。不同时为 null */
  config: PluginConfig | null;
}

function getSources({ origin, config }: EffectivePlugin): PluginLevel[] {
  if (origin.kind === 'single') {
    return origin.source === 'NONE' ? [] : [origin.source];
  }
  // 白名单可能是被显式清空的,这时没有限制,不算来源
  const hasAllow = readList(config?.allow).length > 0 && origin.allow !== 'NONE';
  return [...(hasAllow ? [origin.allow] : []), ...origin.deny].filter(
    (source): source is PluginLevel => source !== 'NONE',
  );
}

function getSharedConfig(plugins: readonly EffectivePlugin[]): PluginConfig | null {
  const [first] = plugins;
  if (!first?.config) {
    return null;
  }
  const text = JSON.stringify(first.config);
  return plugins.every((plugin) => JSON.stringify(plugin.config) === text) ? first.config : null;
}

/** 按插件汇总,顺序与插件目录相同 */
export function summarizeCoverage(rules: readonly EffectivePlugins[]): PluginCoverage[] {
  const byName = new Map<string, EffectivePlugin[]>();
  // 每条规则只列出适用的插件。从最全的一条开始,顺序才与目录一致
  const sorted = [...rules].sort((left, right) => right.plugins.length - left.plugins.length);
  for (const plugin of sorted.flatMap((rule) => rule.plugins)) {
    byName.set(plugin.name, [...(byName.get(plugin.name) ?? []), plugin]);
  }
  return [...byName].map(([name, plugins]) => {
    const enabled = plugins.filter((plugin) => plugin.isEnabled);
    const sources = new Set(enabled.flatMap(getSources));
    return {
      name,
      ruleCount: rules.length,
      enabledCount: enabled.length,
      sources: LEVELS.filter((level) => sources.has(level)),
      config: getSharedConfig(enabled),
    };
  });
}

/** 最终需要访问密钥的规则的路径,包括从站点继承的 */
export function getKeyRequiredPaths(rules: readonly EffectivePlugins[]): string[] {
  return rules
    .filter((rule) => rule.plugins.some(({ name, isEnabled }) => name === KEY_AUTH && isEnabled))
    .map((rule) => rule.path);
}

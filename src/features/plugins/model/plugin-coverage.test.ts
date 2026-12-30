import { describe, expect, it } from 'vitest';

import type { EffectivePlugin, EffectivePlugins, PluginSource } from './plugin';
import { getKeyRequiredPaths, summarizeCoverage } from './plugin-coverage';

function plugin(
  name: string,
  source: PluginSource,
  config: Record<string, unknown> | null = null,
): EffectivePlugin {
  return {
    name,
    mode: 'INHERIT',
    isEnabled: config !== null,
    config,
    origin: { kind: 'single', source, isEnforced: false },
  };
}

function rule(ruleId: number, path: string, plugins: EffectivePlugin[]): EffectivePlugins {
  return { ruleId, path, type: 'PROXY', plugins, rateLimitBy: null };
}

describe('站点的插件汇总', () => {
  it('数出启用的规则和来源;配置都相同时才给出配置', () => {
    const rules = [
      rule(1, '/', [plugin('rate-limiting', 'SITE', { second: 50 })]),
      rule(2, '/api', [
        plugin('key-auth', 'SITE', {}),
        plugin('rate-limiting', 'RULE', { second: 5 }),
      ]),
      rule(3, '/public', [plugin('key-auth', 'RULE'), plugin('rate-limiting', 'RULE')]),
    ];
    expect(summarizeCoverage(rules)).toEqual([
      // 第一条规则没有访问密钥,顺序仍然与目录相同;总数包括不适用的规则
      { name: 'key-auth', ruleCount: 3, enabledCount: 1, sources: ['SITE'], config: {} },
      {
        name: 'rate-limiting',
        ruleCount: 3,
        enabledCount: 2,
        sources: ['SITE', 'RULE'],
        config: null,
      },
    ]);
    expect(getKeyRequiredPaths(rules)).toEqual(['/api']);
  });

  it('IP 名单:清空的白名单不算来源,黑名单合并各层', () => {
    const lists: EffectivePlugin = {
      name: 'ip-restriction',
      mode: 'OVERRIDE',
      isEnabled: true,
      config: { allow: [], deny: ['203.0.113.9'] },
      origin: {
        kind: 'ipLists',
        allow: 'RULE',
        deny: ['GLOBAL', 'SITE'],
        isDenyEnforced: true,
        globalDenyCount: 1,
      },
    };
    expect(summarizeCoverage([rule(1, '/', [lists])])[0]?.sources).toEqual(['GLOBAL', 'SITE']);
  });
});

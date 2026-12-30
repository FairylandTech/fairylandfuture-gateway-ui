import { describe, expect, it } from 'vitest';

import { buildInitialPlugins, createInitialPluginEntry } from './initial-plugins';
import type { PluginDefinition } from './plugin';

function definition(
  name: string,
  ruleTypes: PluginDefinition['ruleTypes'],
  levels: PluginDefinition['levels'] = ['SITE', 'RULE'],
): PluginDefinition {
  return { name, title: name, description: '', levels, ruleTypes, fields: [] };
}

const KEY_AUTH = definition('key-auth', ['PROXY']);
const CORS = definition('cors', ['PROXY', 'STATIC']);
const DEFINITIONS = [KEY_AUTH, CORS, definition('global-only', ['PROXY'], ['GLOBAL'])];

describe('buildInitialPlugins', () => {
  it('没有添加时是空的;禁用不带配置', () => {
    const target = { level: 'RULE', ruleType: 'PROXY' } as const;
    expect(buildInitialPlugins(DEFINITIONS, undefined, target)).toEqual({});
    expect(
      buildInitialPlugins(
        DEFINITIONS,
        [createInitialPluginEntry(KEY_AUTH), { name: 'cors', mode: 'DISABLED' }],
        target,
      ),
    ).toEqual({ 'key-auth': { mode: 'OVERRIDE', config: {} }, cors: { mode: 'DISABLED' } });
  });

  it('不适用于规则类型或层级的不提交,不认识的内容忽略', () => {
    const entries = [
      createInitialPluginEntry(KEY_AUTH),
      createInitialPluginEntry(CORS),
      { name: 'global-only' },
      { name: 'unknown' },
      undefined,
    ];
    expect(
      Object.keys(buildInitialPlugins(DEFINITIONS, entries, { level: 'RULE', ruleType: 'STATIC' })),
    ).toEqual(['cors']);
    expect(Object.keys(buildInitialPlugins(DEFINITIONS, entries, { level: 'SITE' }))).toEqual([
      'key-auth',
      'cors',
    ]);
  });
});

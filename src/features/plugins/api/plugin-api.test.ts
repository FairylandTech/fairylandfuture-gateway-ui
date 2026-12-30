import { http } from 'msw';
import { describe, expect, it } from 'vitest';

import { apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { PLUGIN_CATALOG } from '@/test/plugin-catalog';

import {
  getEffectivePlugins,
  listPluginDefinitions,
  previewPluginChange,
  updatePluginSetting,
} from './plugin-api';

describe('插件接口', () => {
  it('目录里已经有字段的定义,不需要再请求 schema', async () => {
    server.use(http.get('*/api/v1/plugins', () => apiSuccess(PLUGIN_CATALOG)));
    const definitions = await listPluginDefinitions();
    expect(definitions.map((definition) => definition.name)).toEqual([
      'ip-restriction',
      'key-auth',
      'rate-limiting',
      'cors',
      'request-size-limiting',
    ]);
    expect(definitions[1]).toMatchObject({ levels: ['SITE', 'RULE'], ruleTypes: ['PROXY'] });
    expect(definitions[2]?.fields[0]).toMatchObject({
      name: 'second',
      type: 'INTEGER',
      isRequired: false,
      minimum: 1,
    });
  });

  it('ip-restriction 的来源在 sources 里,没有 source 和 enforced', async () => {
    server.use(
      http.get('*/api/v1/sites/1/rules/2/plugins/effective', () =>
        apiSuccess({
          siteId: 1,
          ruleId: 2,
          path: '/api/',
          type: 'PROXY',
          rateLimitBy: null,
          httpRedirectStatus: null,
          plugins: [
            {
              name: 'ip-restriction',
              mode: 'DISABLED',
              enabled: true,
              config: { allow: [], deny: [] },
              sources: { allow: 'RULE', deny: ['GLOBAL'] },
              enforcedFields: ['deny'],
              globalDenyCount: 3,
            },
            {
              name: 'rate-limiting',
              mode: 'INHERIT',
              enabled: false,
              source: 'NONE',
              enforced: false,
            },
          ],
        }),
      ),
    );
    const { plugins, rateLimitBy } = await getEffectivePlugins(1, 2);
    expect(rateLimitBy).toBeNull();
    expect(plugins[0]).toMatchObject({
      mode: 'DISABLED',
      isEnabled: true,
      origin: {
        kind: 'ipLists',
        allow: 'RULE',
        deny: ['GLOBAL'],
        isDenyEnforced: true,
        globalDenyCount: 3,
      },
    });
    expect(plugins[1]).toEqual({
      name: 'rate-limiting',
      mode: 'INHERIT',
      isEnabled: false,
      config: null,
      origin: { kind: 'single', source: 'NONE', isEnforced: false },
    });
  });

  it('禁用和恢复继承的请求不带 config 和 enforced', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.put('*/api/v1/sites/1/plugins/cors', async ({ request }) => {
        bodies.push(await request.json());
        return apiSuccess({ name: 'cors', scope: 'SITE', siteId: 1, mode: 'DISABLED' });
      }),
      http.post('*/api/v1/global/plugins/cors/preview', async ({ request }) => {
        bodies.push(await request.json());
        return apiSuccess({ affectedSiteCount: 0, affectedRuleCount: 0, changes: [] });
      }),
    );
    await updatePluginSetting({ level: 'SITE', siteId: 1 }, 'cors', { mode: 'DISABLED' });
    await previewPluginChange({ level: 'GLOBAL' }, 'cors', { mode: 'INHERIT' });
    await previewPluginChange({ level: 'GLOBAL' }, 'cors', {
      mode: 'OVERRIDE',
      config: { origins: ['*'] },
      isEnforced: true,
    });
    expect(bodies).toEqual([
      { mode: 'DISABLED' },
      { mode: 'INHERIT' },
      { mode: 'OVERRIDE', config: { origins: ['*'] }, enforced: true },
    ]);
  });
});

import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, type JsonBodyType } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiFailure, apiSuccess, REGULAR_USER } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { PLUGIN_CATALOG } from '@/test/plugin-catalog';
import { renderWithProviders, type RenderOptions } from '@/test/render-with-providers';

import { SitePluginsPanel } from './site-plugins-panel';

const RULES = [
  { ruleId: 11, path: '/', type: 'STATIC' },
  { ruleId: 12, path: '/api/', type: 'PROXY' },
] as const;

const OFF = { mode: 'INHERIT', enabled: false, source: 'NONE', enforced: false };
const NO_IP = {
  name: 'ip-restriction',
  mode: 'INHERIT',
  enabled: false,
  sources: { allow: 'NONE', deny: [] },
  enforcedFields: [],
  globalDenyCount: 0,
};
const SITE_LIMIT = {
  name: 'rate-limiting',
  mode: 'INHERIT',
  enabled: true,
  source: 'SITE',
  enforced: false,
  config: { second: 50 },
};

function effective(...plugins: { name: string }[]) {
  const all = [
    NO_IP,
    { ...OFF, name: 'key-auth' },
    { ...OFF, name: 'rate-limiting' },
    { ...OFF, name: 'cors' },
    { ...OFF, name: 'request-size-limiting' },
  ];
  return {
    siteId: 1,
    ruleId: 12,
    path: '/api/',
    type: 'PROXY',
    plugins: all.map((item) => plugins.find(({ name }) => name === item.name) ?? item),
    rateLimitBy: 'IP',
    httpRedirectStatus: 308,
  } as JsonBodyType;
}

function setting(name: string, extra: Record<string, JsonBodyType> = {}) {
  return {
    name,
    scope: 'SITE',
    siteId: 1,
    mode: 'OVERRIDE',
    config: {},
    enforced: false,
    ...extra,
  };
}

let changes: { method: string; path: string; body: unknown }[] = [];
let globalSettings: JsonBodyType[] = [];
let siteSettings: JsonBodyType[] = [];
let ruleSettings: JsonBodyType[] = [];
let ruleEffective: JsonBodyType = effective();
let previewResponse: () => Response = () => apiSuccess({});
let requestedPaths: string[] = [];

beforeEach(() => {
  changes = [];
  globalSettings = [];
  siteSettings = [];
  ruleSettings = [];
  ruleEffective = effective();
  requestedPaths = [];
  previewResponse = () => apiSuccess({ affectedSiteCount: 0, affectedRuleCount: 0, changes: [] });
  const record = async (request: Request) => {
    changes.push({
      method: request.method,
      path: new URL(request.url).pathname.replace('/api/v1', ''),
      body: request.method === 'DELETE' ? undefined : await request.json(),
    });
  };
  server.use(
    http.get('*/api/v1/*', ({ request }) => {
      const path = new URL(request.url).pathname.replace('/api/v1', '');
      requestedPaths.push(path);
      switch (path) {
        case '/plugins':
          return apiSuccess(PLUGIN_CATALOG);
        case '/global/plugins':
          return apiSuccess(globalSettings);
        case '/sites/1/plugins':
          return apiSuccess(siteSettings);
        case '/sites/1/rules/12/plugins':
          return apiSuccess(ruleSettings);
        case '/sites/1/rules/12/plugins/effective':
          return apiSuccess(ruleEffective);
        default:
          return apiFailure(404, 'NOT_FOUND');
      }
    }),
    http.post('*/api/v1/*', async ({ request }) => {
      await record(request);
      return previewResponse();
    }),
    http.put('*/api/v1/*', async ({ request }) => {
      await record(request);
      return apiSuccess(setting('rate-limiting'));
    }),
    http.delete('*/api/v1/*', async ({ request }) => {
      await record(request);
      return new Response(null, { status: 204 });
    }),
  );
});

function renderPanel({
  accessKeyCount = 1,
  ...options
}: RenderOptions & { accessKeyCount?: number } = {}) {
  const onChanged = vi.fn();
  const view = renderWithProviders(
    <SitePluginsPanel
      siteId={1}
      rules={RULES}
      accessKeyCount={accessKeyCount}
      onChanged={onChanged}
    />,
    { path: '/sites/1/plugins?rule=12', ...options },
  );
  return { ...view, onChanged };
}

/** 两张表里都有同名的插件,按表格区分 */
async function findRow(table: 'site' | 'rule', plugin: string) {
  const heading = table === 'site' ? 'Set on this site' : 'Set on this rule';
  const header = await screen.findByRole('columnheader', { name: heading });
  const container = header.closest('table')!;
  const cell = await within(container).findByText(plugin);
  return within(cell.closest('tr')!);
}

/** Ant Design 在测试环境里给所有标题相同的 id,对话框的名称不可靠,所以检查标题的文字 */
async function findDialog(title: string) {
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByText(title)).toBeInTheDocument();
  return dialog;
}

describe('SitePluginsPanel', () => {
  it('继承时不把上级的设置填进表单;保存后只提交填写的字段', async () => {
    globalSettings = [setting('rate-limiting', { config: { second: 100 }, enforced: true })];
    const user = userEvent.setup();
    const { onChanged } = renderPanel();
    const row = await findRow('site', 'Rate limit');
    expect(await row.findByText('100 per second')).toBeInTheDocument();
    expect(row.getByText('Enforced')).toBeInTheDocument();
    await user.click(row.getByRole('button', { name: 'Set: Rate limit' }));

    const drawer = await findDialog('Rate limit · whole site');
    const perSecond = drawer.getByRole('spinbutton', { name: 'Per second' });
    expect(perSecond).toHaveValue('');
    await user.click(drawer.getByRole('button', { name: 'Save' }));
    expect(await drawer.findByText('Enter at least one limit.')).toBeInTheDocument();
    expect(changes).toEqual([]);

    await user.type(perSecond, '50');
    await user.type(drawer.getByRole('spinbutton', { name: 'Per minute' }), '10');
    await user.click(drawer.getByRole('button', { name: 'Save' }));
    expect(
      await drawer.findByText('A longer window can’t allow fewer requests than a shorter one.'),
    ).toBeInTheDocument();
    await user.clear(drawer.getByRole('spinbutton', { name: 'Per minute' }));
    await user.click(drawer.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(changes).toEqual([
      {
        method: 'PUT',
        path: '/sites/1/plugins/rate-limiting',
        body: { mode: 'OVERRIDE', config: { second: 50 } },
      },
    ]);
  });

  it('规则显示最终结果和来源;禁用前先预览,按总数提醒放宽,确认后才提交', async () => {
    ruleEffective = effective(SITE_LIMIT);
    previewResponse = () =>
      apiSuccess({
        affectedSiteCount: 1,
        affectedRuleCount: 25,
        relaxedRuleCount: 21,
        reviewRuleCount: 0,
        truncated: true,
        changes: [
          {
            siteId: 1,
            siteName: 'Customer portals',
            ruleId: 12,
            path: '/api/',
            plugins: [
              {
                name: 'rate-limiting',
                impact: 'TIGHTENED',
                before: SITE_LIMIT,
                after: { ...OFF, name: 'rate-limiting', mode: 'DISABLED', source: 'RULE' },
              },
            ],
          },
        ],
      });
    const user = userEvent.setup();
    const { onChanged } = renderPanel();
    const row = await findRow('rule', 'Rate limit');
    expect(row.getByText('Inherit')).toBeInTheDocument();
    expect(row.getByText('50 per second')).toBeInTheDocument();
    expect(row.getByText('Counted per visitor IP')).toBeInTheDocument();
    expect(row.getByText('Site')).toBeInTheDocument();

    await user.click(row.getByRole('button', { name: 'Disable: Rate limit' }));
    const dialog = await findDialog('Disable Rate limit on /api/?');
    expect(await dialog.findByText('Limits are relaxed on 21 rules')).toBeInTheDocument();
    expect(dialog.getByText(/Only the first 1 is listed/)).toBeInTheDocument();
    expect(changes.map(({ method, path }) => `${method} ${path}`)).toEqual([
      'POST /sites/1/rules/12/plugins/rate-limiting/preview',
    ]);

    await user.click(dialog.getByRole('button', { name: 'Disable' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(changes[1]).toEqual({
      method: 'PUT',
      path: '/sites/1/rules/12/plugins/rate-limiting',
      body: { mode: 'DISABLED' },
    });
  });

  it('恢复继承是删除本层的设置;预览失败时不能确认', async () => {
    siteSettings = [setting('cors', { mode: 'DISABLED' })];
    previewResponse = () => apiFailure(422, 'VALIDATION_FAILED');
    const user = userEvent.setup();
    const { onChanged } = renderPanel();
    const row = await findRow('site', 'Cross-origin access (CORS)');
    expect(row.getByText('Disabled')).toBeInTheDocument();
    expect(row.queryByRole('button', { name: /^Disable/ })).not.toBeInTheDocument();
    await user.click(row.getByRole('button', { name: /^Inherit again/ }));

    const dialog = within(await screen.findByRole('dialog'));
    expect(await dialog.findByText('Couldn’t work out what will change')).toBeInTheDocument();
    expect(dialog.getByRole('button', { name: 'Inherit again' })).toBeDisabled();

    previewResponse = () => apiSuccess({ affectedRuleCount: 0, changes: [] });
    await user.click(dialog.getByRole('button', { name: 'Try again' }));
    expect(await dialog.findByText('Nothing changes for visitors.')).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Inherit again' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(changes.at(-2)?.body).toEqual({ mode: 'INHERIT' });
    expect(changes.at(-1)).toMatchObject({ method: 'DELETE', path: '/sites/1/plugins/cors' });
  });

  it('白名单可以清空;被强制的设置照常显示,并说明现在不起作用', async () => {
    siteSettings = [
      setting('ip-restriction', { config: { deny: ['203.0.113.9'] }, globalDenyEnforced: true }),
      setting('rate-limiting', { config: { second: 5 }, overriddenByEnforced: true }),
    ];
    const user = userEvent.setup();
    renderPanel();
    const limit = await findRow('site', 'Rate limit');
    expect(await limit.findByText('5 per second')).toBeInTheDocument();
    expect(limit.getByText(/Has no effect now/)).toBeInTheDocument();
    const row = await findRow('site', 'IP lists');
    expect(row.getByText(/The global blocklist still applies/)).toBeInTheDocument();
    await user.click(row.getByRole('button', { name: 'Edit: IP lists' }));

    const drawer = within(await screen.findByRole('dialog'));
    expect(drawer.getByRole('radio', { name: 'Inherit' })).toBeChecked();
    expect(drawer.getByLabelText('Blocklist')).toHaveValue('203.0.113.9');
    await user.click(drawer.getByText('Clear'));
    await user.click(drawer.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(changes).toHaveLength(1));
    expect(changes[0]?.body).toEqual({
      mode: 'OVERRIDE',
      config: { allow: [], deny: ['203.0.113.9'] },
    });
  });

  it('普通用户不请求全局的设置,只看到全局黑名单的条数', async () => {
    ruleEffective = effective({
      ...NO_IP,
      enabled: true,
      config: { allow: [], deny: [] },
      sources: { allow: 'NONE', deny: ['GLOBAL'] },
      enforcedFields: ['deny'],
      globalDenyCount: 3,
    } as { name: string });
    renderPanel({ user: REGULAR_USER });
    const row = await findRow('rule', 'IP lists');
    expect(row.getByText(/3 global blocklist entries also apply/)).toBeInTheDocument();
    expect(row.getByText('Blocklist: Global')).toBeInTheDocument();
    expect(row.getByText('Enforced')).toBeInTheDocument();
    expect(
      (await findRow('site', 'IP lists')).getByText(/Open a rule below to see the result/),
    ).toBeInTheDocument();
    expect(requestedPaths).not.toContain('/global/plugins');
  });

  it('站点还没有访问密钥时先提醒,仍然可以保存', async () => {
    const user = userEvent.setup();
    renderPanel({ accessKeyCount: 0 });
    const row = await findRow('rule', 'Access key');
    await user.click(row.getByRole('button', { name: 'Set: Access key' }));
    const drawer = await findDialog('Access key · /api/');
    expect(drawer.getByText('This site has no access keys yet')).toBeInTheDocument();
    expect(drawer.getByRole('link', { name: 'Access keys' })).toHaveAttribute(
      'href',
      '/sites/1/keys',
    );
    await user.click(drawer.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(changes).toHaveLength(1));
    expect(changes[0]).toMatchObject({
      path: '/sites/1/rules/12/plugins/key-auth',
      body: { mode: 'OVERRIDE', config: {} },
    });
  });

  it('网关说明了是哪个字段时标在字段上', async () => {
    server.use(
      http.put('*/api/v1/sites/1/plugins/cors', () =>
        apiFailure(422, 'VALIDATION_FAILED', {
          message: '插件 cors 的 origins 应为完整的来源',
          details: { plugin: 'cors', field: 'origins' },
        }),
      ),
    );
    const user = userEvent.setup();
    renderPanel();
    const row = await findRow('site', 'Cross-origin access (CORS)');
    await user.click(row.getByRole('button', { name: /^Set/ }));
    const drawer = within(await screen.findByRole('dialog'));
    await user.type(drawer.getByLabelText(/Allowed origins/), 'https://app.example.com');
    await user.click(drawer.getByRole('button', { name: 'Save' }));
    expect(await drawer.findByText('Couldn’t save Cross-origin access (CORS)')).toBeInTheDocument();
    expect(drawer.getByText('插件 cors 的 origins 应为完整的来源')).toBeInTheDocument();
  });

  it('不认识的插件显示后端的名称,用通用的表单设置', async () => {
    server.use(
      http.get('*/api/v1/plugins', () =>
        apiSuccess([
          {
            name: 'new-plugin',
            title: '新插件',
            description: '以后增加的插件',
            scopes: ['SITE'],
            ruleTypes: ['PROXY'],
            fields: [
              { name: 'size', type: 'INTEGER', description: '大小', required: true, minimum: 1 },
              { name: 'level', type: 'ENUM', description: '级别', options: ['low', 'high'] },
            ],
          },
        ]),
      ),
    );
    const user = userEvent.setup();
    renderPanel({ path: '/sites/1/plugins?rule=' });
    const row = await findRow('site', '新插件');
    await user.click(row.getByRole('button', { name: 'Set: 新插件' }));
    const drawer = within(await screen.findByRole('dialog'));
    await user.type(drawer.getByRole('spinbutton', { name: 'size' }), '8');
    await user.click(drawer.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(changes).toHaveLength(1));
    expect(changes[0]).toMatchObject({
      path: '/sites/1/plugins/new-plugin',
      body: { mode: 'OVERRIDE', config: { size: 8 } },
    });
  });
});

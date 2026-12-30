import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { apiFailure, apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { PLUGIN_CATALOG } from '@/test/plugin-catalog';
import { renderWithProviders } from '@/test/render-with-providers';

import type { Site } from '../model/site';
import { SiteRulesForm } from './site-rules-form';

const SITE: Site = {
  id: 1,
  name: 'Customer portals',
  owner: 'admin',
  domains: ['acme.portal.example.net'],
  forceHttps: true,
  ipAllow: [],
  ipDeny: [],
  rules: [
    {
      ruleId: 11,
      type: 'STATIC',
      path: '/',
      spaFallback: true,
      stripPrefix: false,
      rateLimit: null,
    },
    {
      ruleId: 12,
      type: 'PROXY',
      path: '/api/',
      upstream: 'order-api',
      websocket: false,
      requireKey: true,
      readTimeout: 360,
      rateLimit: { second: 10, minute: 300, hour: null },
    },
  ],
  currentRelease: 7,
  externalRef: 'crm-4412',
  createdAt: '2026-10-08T03:02:00Z',
  updatedAt: '2026-12-18T06:32:00Z',
};

beforeEach(() => {
  server.use(http.get('*/api/v1/plugins', () => apiSuccess(PLUGIN_CATALOG)));
});

describe('SiteRulesForm', () => {
  it('保存时提交全部规则:域名用保存前重新读取的值,不带旧的访问控制字段', async () => {
    let body: Record<string, unknown> | undefined;
    const latest = { ...SITE, domains: [...SITE.domains, 'added-meanwhile.example.com'] };
    server.use(
      http.get('*/api/v1/upstreams', () =>
        apiSuccess([{ id: 1, name: 'order-api', targets: ['backend:8080'] }]),
      ),
      http.get('*/api/v1/sites/1', () => apiSuccess(latest)),
      http.put('*/api/v1/sites/1', async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return apiSuccess({ ...latest, ...body });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<SiteRulesForm site={SITE} accessKeyCount={1} />, {
      path: '/sites/1/rules',
    });

    await user.click(screen.getByRole('switch', { name: 'WebSocket support' }));
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(body).toBeDefined());
    expect(body).toEqual({
      name: 'Customer portals',
      domains: ['acme.portal.example.net', 'added-meanwhile.example.com'],
      forceHttps: true,
      preservePlugins: true,
      rules: [
        { ruleId: 11, path: '/', type: 'STATIC', spaFallback: true, stripPrefix: false },
        {
          ruleId: 12,
          path: '/api/',
          type: 'PROXY',
          upstream: 'order-api',
          websocket: true,
          readTimeout: 360,
        },
      ],
    });
    expect(await screen.findByText('Rules saved')).toBeInTheDocument();
  });

  it('改路径时带着原来的编号,新增的规则不带;交换路径后编号跟着规则走', async () => {
    let body: { rules: Record<string, unknown>[] } | undefined;
    server.use(
      http.get('*/api/v1/upstreams', () =>
        apiSuccess([{ id: 1, name: 'order-api', targets: ['backend:8080'] }]),
      ),
      http.get('*/api/v1/sites/1', () => apiSuccess(SITE)),
      http.put('*/api/v1/sites/1', async ({ request }) => {
        body = (await request.json()) as { rules: Record<string, unknown>[] };
        return apiSuccess({
          ...SITE,
          rules: body.rules.map((rule, index) => ({ ruleId: 13 + index, ...rule })),
        });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<SiteRulesForm site={SITE} accessKeyCount={1} />, {
      path: '/sites/1/rules',
    });

    const setPath = async (index: number, path: string) => {
      const input = screen.getByLabelText(`Rule ${String(index)} · Path`);
      await user.clear(input);
      await user.type(input, path);
    };
    await setPath(1, '/api/');
    await setPath(2, '/');
    await user.click(screen.getByRole('button', { name: 'Add rule' }));
    await setPath(3, '/docs');
    await user.click(screen.getAllByText('Static files')[2]!);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(body).toBeDefined());
    expect(body?.rules.map(({ ruleId, path }) => ({ ruleId, path }))).toEqual([
      { ruleId: 11, path: '/api/' },
      { ruleId: 12, path: '/' },
      { ruleId: undefined, path: '/docs' },
    ]);
    expect(body?.rules[2]).not.toHaveProperty('ruleId');
  });

  it('新增的规则和它的插件一次提交;没有选择插件时也要写明', async () => {
    let body: { rules: Record<string, unknown>[] } | undefined;
    server.use(
      http.get('*/api/v1/upstreams', () => apiSuccess([])),
      http.get('*/api/v1/sites/1', () => apiSuccess(SITE)),
      http.put('*/api/v1/sites/1', async ({ request }) => {
        body = (await request.json()) as { rules: Record<string, unknown>[] };
        return apiSuccess(SITE);
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(
      <SiteRulesForm site={{ ...SITE, rules: SITE.rules.slice(0, 1) }} accessKeyCount={0} />,
      { path: '/sites/1/rules' },
    );
    server.use(
      http.get('*/api/v1/sites/1', () => apiSuccess({ ...SITE, rules: SITE.rules.slice(0, 1) })),
    );
    // 原有的规则到“插件”标签页里设置
    expect(screen.getByRole('link', { name: 'Plugins tab: rule 1' })).toHaveAttribute(
      'href',
      '/sites/1/plugins?rule=11',
    );
    for (const path of ['/docs', '/private']) {
      await user.click(screen.getByRole('button', { name: 'Add rule' }));
      const index = path === '/docs' ? 2 : 3;
      await user.type(screen.getByLabelText(`Rule ${String(index)} · Path`), path);
      await user.click(screen.getAllByText('Static files')[index - 1]!);
    }
    await user.click(await screen.findByRole('button', { name: 'Add plugin: Rule 3' }));
    // 访问密钥不适用于静态文件规则
    expect(screen.queryByRole('menuitem', { name: 'Access key' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: 'Rate limit' }));
    const limit = within(await screen.findByRole('group', { name: 'Rule 3 · Rate limit' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await limit.findByText('Enter at least one limit.')).toBeInTheDocument();
    expect(body).toBeUndefined();

    await user.type(limit.getByRole('spinbutton', { name: 'Per second' }), '5');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(body).toBeDefined());
    expect(body?.rules.map((rule) => rule.initialPlugins)).toEqual([
      undefined,
      {},
      { 'rate-limiting': { mode: 'OVERRIDE', config: { second: 5 } } },
    ]);
  });

  it('删除有插件设置的规则前列出来确认;不能马上用同样的路径新建', async () => {
    let putCount = 0;
    server.use(
      http.get('*/api/v1/upstreams', () =>
        apiSuccess([{ id: 1, name: 'order-api', targets: ['backend:8080'] }]),
      ),
      http.get('*/api/v1/sites/1', () => apiSuccess(SITE)),
      http.get('*/api/v1/sites/1/rules/11/plugins', () =>
        apiSuccess([
          { name: 'cors', scope: 'RULE', mode: 'DISABLED' },
          { name: 'request-size-limiting', scope: 'RULE', mode: 'OVERRIDE', config: {} },
        ]),
      ),
      http.put('*/api/v1/sites/1', () => {
        putCount += 1;
        return apiSuccess({ ...SITE, rules: SITE.rules.slice(1) });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<SiteRulesForm site={SITE} accessKeyCount={1} />, {
      path: '/sites/1/rules',
    });
    await user.click(screen.getByRole('button', { name: 'Remove rule 1' }));

    await user.click(screen.getByRole('button', { name: 'Add rule' }));
    await user.type(screen.getByLabelText('Rule 2 · Path'), '/');
    await user.click(screen.getAllByText('Static files')[1]!);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(
      await screen.findByText(/This path belongs to the rule you just removed/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove rule 2' }));

    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    const dialog = within(await screen.findByRole('dialog'));
    expect(dialog.getAllByText('Remove 1 rule that has plugin settings?')).not.toHaveLength(0);
    expect(dialog.getByText(/Cross-origin access \(CORS\), Request size/)).toBeInTheDocument();
    expect(putCount).toBe(0);
    await user.click(dialog.getByRole('button', { name: 'Remove and save' }));
    await waitFor(() => expect(putCount).toBe(1));
  });

  it('规则改了类型后插件不再适用:说明是哪条规则,给出“插件”标签页的链接', async () => {
    server.use(
      http.get('*/api/v1/upstreams', () => apiSuccess([])),
      http.get('*/api/v1/sites/1', () => apiSuccess(SITE)),
      http.put('*/api/v1/sites/1', () =>
        apiFailure(409, 'CONFLICT', { details: { ruleId: 12, plugin: 'key-auth' } }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<SiteRulesForm site={SITE} accessKeyCount={1} />, {
      path: '/sites/1/rules',
    });
    await user.click(screen.getAllByText('Static files')[1]!);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('This rule’s type can’t be changed')).toBeInTheDocument();
    expect(screen.getByText(/Rule \/api\/ has Access key set/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open plugins' })).toHaveAttribute(
      'href',
      '/sites/1/plugins?rule=12',
    );
  });

  it('打开之后规则被别人增加过:不保存,重新加载后可以再改', async () => {
    let putCount = 0;
    const [firstRule] = SITE.rules;
    const latest = { ...SITE, rules: [...SITE.rules, { ...firstRule, ruleId: 20, path: '/new' }] };
    server.use(
      http.get('*/api/v1/upstreams', () =>
        apiSuccess([{ id: 1, name: 'order-api', targets: ['backend:8080'] }]),
      ),
      http.get('*/api/v1/sites/1', () => apiSuccess(latest)),
      http.put('*/api/v1/sites/1', () => {
        putCount += 1;
        return apiSuccess(latest);
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<SiteRulesForm site={SITE} accessKeyCount={1} />, {
      path: '/sites/1/rules',
    });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('This site’s rules have changed')).toBeInTheDocument();
    expect(putCount).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Reload rules' }));
    expect(await screen.findByDisplayValue('/new')).toBeInTheDocument();
    expect(screen.queryByText('This site’s rules have changed')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(putCount).toBe(1));
  });

  it('站点没有域名时不能保存,提示先增加域名', async () => {
    server.use(http.get('*/api/v1/upstreams', () => apiSuccess([])));
    renderWithProviders(<SiteRulesForm site={{ ...SITE, domains: [] }} accessKeyCount={1} />, {
      path: '/sites/1/rules',
    });
    expect(await screen.findByText('Add a domain before changing settings')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });

  it('Kong 没有响应时说明修改已经回滚', async () => {
    server.use(
      http.get('*/api/v1/upstreams', () =>
        apiSuccess([{ id: 1, name: 'order-api', targets: ['backend:8080'] }]),
      ),
      http.get('*/api/v1/sites/1', () => apiSuccess(SITE)),
      http.put('*/api/v1/sites/1', () => apiFailure(503, 'KONG_UNAVAILABLE')),
    );
    const user = userEvent.setup();
    renderWithProviders(<SiteRulesForm site={SITE} accessKeyCount={1} />, {
      path: '/sites/1/rules',
    });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(
      await screen.findByText(
        'Kong didn’t respond, so the change was rolled back. Nothing was changed. Try again.',
      ),
    ).toBeInTheDocument();
  });
});

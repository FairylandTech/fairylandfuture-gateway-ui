import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';

import { apiFailure, apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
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

describe('SiteRulesForm', () => {
  it('保存时提交全部内容:域名用保存前重新读取的值,保留读超时、限流和去掉前缀的设置', async () => {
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
    renderWithProviders(<SiteRulesForm site={SITE} />, { path: '/sites/1/rules' });

    await user.type(screen.getByLabelText('IP blocklist'), '203.0.113.9');
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(body).toBeDefined());
    expect(body).toEqual({
      name: 'Customer portals',
      domains: ['acme.portal.example.net', 'added-meanwhile.example.com'],
      forceHttps: true,
      ipAllow: [],
      ipDeny: ['203.0.113.9'],
      rules: [
        { ruleId: 11, path: '/', type: 'STATIC', spaFallback: true, stripPrefix: false },
        {
          ruleId: 12,
          path: '/api/',
          type: 'PROXY',
          upstream: 'order-api',
          websocket: false,
          requireKey: true,
          readTimeout: 360,
          rateLimit: { second: 10, minute: 300 },
        },
      ],
    });
    expect(await screen.findByText('Rules and access control saved')).toBeInTheDocument();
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
    renderWithProviders(<SiteRulesForm site={SITE} />, { path: '/sites/1/rules' });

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
    renderWithProviders(<SiteRulesForm site={SITE} />, { path: '/sites/1/rules' });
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
    renderWithProviders(<SiteRulesForm site={{ ...SITE, domains: [] }} />, {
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
    renderWithProviders(<SiteRulesForm site={SITE} />, { path: '/sites/1/rules' });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(
      await screen.findByText(
        'Kong didn’t respond, so the change was rolled back. Nothing was changed. Try again.',
      ),
    ).toBeInTheDocument();
  });
});

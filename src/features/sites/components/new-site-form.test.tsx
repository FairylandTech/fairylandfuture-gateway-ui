import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';

import { apiFailure, apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderWithProviders } from '@/test/render-with-providers';

import { NewSiteForm } from './new-site-form';

const UPSTREAMS = [{ id: 1, name: 'order-api', targets: ['backend:8080'] }];
const USERS = [
  { id: 1, name: 'admin', role: 'ADMIN', enabled: true, createdAt: '2026-01-01T00:00:00Z' },
  { id: 2, name: 'alice', role: 'USER', enabled: true, createdAt: '2026-01-01T00:00:00Z' },
];

function siteResponse(body: Record<string, unknown>) {
  return {
    id: 9,
    owner: 'admin',
    currentRelease: null,
    externalRef: null,
    createdAt: '2026-12-18T00:00:00Z',
    updatedAt: '2026-12-18T00:00:00Z',
    ...body,
    // 规则的编号由网关分配
    rules: (body.rules as Record<string, unknown>[]).map((rule, index) => ({
      ruleId: index + 1,
      ...rule,
    })),
  };
}

async function fillValidSite(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Name'), 'Order API');
  await user.type(
    screen.getByLabelText('Domains, one per line'),
    'api.example.com{Enter}API.example.com',
  );
  await user.click(screen.getByLabelText('Rule 1 · Upstream'));
  await user.click(await screen.findByTitle('order-api — backend:8080'));
}

describe('NewSiteForm', () => {
  it('实时显示重复和格式不正确的行,有错误时不提交', async () => {
    server.use(
      http.get('*/api/v1/upstreams', () => apiSuccess(UPSTREAMS)),
      http.get('*/api/v1/users', () => apiSuccess(USERS)),
    );
    const user = userEvent.setup();
    renderWithProviders(<NewSiteForm />, { path: '/sites/new' });

    await user.type(
      screen.getByLabelText('Domains, one per line'),
      'a.example.com{Enter}a.example.com{Enter}bad name',
    );
    expect(screen.getByText('1 duplicate line, ignored on submit')).toBeInTheDocument();
    expect(screen.getByText('1 invalid line: bad name')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create site' }));
    expect(await screen.findByText('A few things need fixing')).toBeInTheDocument();
    expect(screen.getByText('Enter a name for the site.')).toBeInTheDocument();
    expect(screen.getByText('Fix or remove the invalid lines.')).toBeInTheDocument();
  });

  it('提交的内容:域名去重,只带当前规则类型的字段,管理员指定的所有者', async () => {
    let body: unknown;
    server.use(
      http.get('*/api/v1/upstreams', () => apiSuccess(UPSTREAMS)),
      http.get('*/api/v1/users', () => apiSuccess(USERS)),
      http.post('*/api/v1/sites', async ({ request }) => {
        body = await request.json();
        return apiSuccess(siteResponse(body as Record<string, unknown>), 201);
      }),
    );
    const user = userEvent.setup();
    const { router } = renderWithProviders(<NewSiteForm />, { path: '/sites/new' });

    await fillValidSite(user);
    await user.click(screen.getByRole('button', { name: 'Create site' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/sites/9'));
    expect(body).toEqual({
      name: 'Order API',
      domains: ['api.example.com'],
      forceHttps: true,
      ipAllow: [],
      ipDeny: [],
      owner: 'admin',
      rules: [
        { path: '/', type: 'PROXY', upstream: 'order-api', websocket: false, requireKey: false },
      ],
    });
  });

  it('网关返回的域名冲突标在域名上,外部标识冲突标在外部标识上并给出已有站点的链接', async () => {
    let calls = 0;
    server.use(
      http.get('*/api/v1/upstreams', () => apiSuccess(UPSTREAMS)),
      http.get('*/api/v1/users', () => apiSuccess(USERS)),
      http.post('*/api/v1/sites', () => {
        calls += 1;
        return calls === 1
          ? apiFailure(409, 'DOMAIN_CONFLICT', { details: { domains: ['api.example.com'] } })
          : apiFailure(409, 'EXTERNAL_REF_CONFLICT', {
              details: { siteId: 12, externalRef: 'orders-01' },
            });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<NewSiteForm />, { path: '/sites/new' });

    await fillValidSite(user);
    await user.click(screen.getByRole('button', { name: 'Create site' }));
    expect(await screen.findByText('The gateway rejected this site')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Already used by another site, or reserved for the management API: api.example.com',
      ),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/External ref/), 'orders-01');
    await user.click(screen.getByRole('button', { name: 'Create site' }));
    expect(await screen.findByText('Site #12 already uses this external ref.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open site #12' })).toHaveAttribute(
      'href',
      '/sites/12',
    );
  });
});

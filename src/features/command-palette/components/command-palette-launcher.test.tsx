import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { apiSuccess, REGULAR_USER } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderWithProviders } from '@/test/render-with-providers';

import { CommandPaletteLauncher } from './command-palette-launcher';

function site(id: number, name: string, domains: string[], externalRef: string | null = null) {
  return {
    id,
    name,
    owner: 'admin',
    domains,
    forceHttps: true,
    ipAllow: [],
    ipDeny: [],
    rules: [],
    currentRelease: null,
    externalRef,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  };
}

// 一个站点有一万个域名:搜索在前端完成,结果里只出现一次
const PORTAL_DOMAINS = Array.from(
  { length: 10_000 },
  (_, index) => `tenant-${String(index).padStart(5, '0')}.portal.example.net`,
);

let requestedPaths: string[] = [];

beforeEach(() => {
  requestedPaths = [];
  server.use(
    http.get('*/api/v1/sites', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname);
      return apiSuccess([
        site(1, 'Customer portals', PORTAL_DOMAINS, 'crm-4412'),
        site(3, 'Order API', ['api.example.com'], 'orders-01'),
      ]);
    }),
    http.get('*/api/v1/upstreams', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname);
      return apiSuccess([
        { id: 1, name: 'order-api', targets: ['backend:8080'] },
        { id: 2, name: 'billing', targets: ['10.0.3.12:9000'] },
      ]);
    }),
    http.get('*/api/v1/users', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname);
      return apiSuccess([
        { id: 1, name: 'admin', role: 'ADMIN', enabled: true, createdAt: '2026-08-14T00:00:00Z' },
        { id: 2, name: 'alice', role: 'USER', enabled: false, createdAt: '2026-09-02T00:00:00Z' },
      ]);
    }),
  );
});

describe('CommandPaletteLauncher', () => {
  it('第一次打开时才加载数据;按域名找到站点,只出现一次,回车进入域名页并搜索这个域名', async () => {
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />);
    expect(requestedPaths).toEqual([]);

    await user.keyboard('{Control>}k{/Control}');
    const input = await screen.findByRole('combobox');
    await waitFor(() => expect(input).toHaveFocus());
    await user.type(input, 'TENANT-01234');

    const dialog = screen.getByRole('dialog', { name: 'Search' });
    const option = await within(dialog).findByRole('menuitem', { name: /Customer portals/ });
    expect(option).toHaveTextContent('tenant-01234.portal.example.net');
    expect(within(dialog).getAllByRole('menuitem', { name: /Customer portals/ })).toHaveLength(1);
    expect(input).toHaveAttribute('aria-activedescendant', option.id);
    expect(requestedPaths.sort()).toEqual(['/api/v1/sites', '/api/v1/upstreams', '/api/v1/users']);

    await user.keyboard('{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/sites/1/domains'));
    expect(router.state.location.search).toBe('?q=tenant-01234.portal.example.net');
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument());
  });

  it('上下键选择;后端按地址也能找到', async () => {
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />);
    await user.click(screen.getByRole('button', { name: /^Search/ }));
    const input = await screen.findByRole('combobox');
    await user.type(input, 'order');

    const site = await screen.findByRole('menuitem', { name: /Order API/ });
    const upstream = await screen.findByRole('menuitem', { name: /order-api/ });
    expect(input).toHaveAttribute('aria-activedescendant', site.id);
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant', upstream.id);
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(input).toHaveAttribute('aria-activedescendant', site.id);

    await user.clear(input);
    await user.type(input, '9000');
    await user.click(await screen.findByRole('menuitem', { name: /billing/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/upstreams'));
  });

  it('没有结果时说明;Esc 关闭', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CommandPaletteLauncher />);
    await user.keyboard('{Meta>}k{/Meta}');
    const input = await screen.findByRole('combobox');
    expect(await screen.findByRole('menuitem', { name: /New site/ })).toBeInTheDocument();
    await user.type(input, 'zzzz');
    expect(await screen.findByText('No results for “zzzz”')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument());
  });

  it('普通用户不请求用户列表,也看不到管理员的页面和操作', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CommandPaletteLauncher />, { user: REGULAR_USER });
    await user.keyboard('{Control>}k{/Control}');
    const input = await screen.findByRole('combobox');
    await user.type(input, 'a');
    await screen.findByRole('menuitem', { name: /Order API/ });

    expect(screen.queryByRole('menuitem', { name: /Audit Logs/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Register upstream/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /alice/ })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /API Keys/ })).toBeInTheDocument();
    expect(requestedPaths).not.toContain('/api/v1/users');
  });

  it('切换主题和语言', async () => {
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />, { path: '/sites?q=x' });
    await user.keyboard('{Control>}k{/Control}');
    await user.type(await screen.findByRole('combobox'), 'language');
    await user.click(await screen.findByRole('menuitem', { name: /Switch language to 简体中文/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/zh-CN/sites'));
    expect(router.state.location.search).toBe('?q=x');
  });
});

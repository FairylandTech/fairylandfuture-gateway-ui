import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, type JsonBodyType } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { apiFailure, apiSuccess, REGULAR_USER } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderWithProviders } from '@/test/render-with-providers';

import { CommandPaletteLauncher } from './command-palette-launcher';
import { recordRecentVisit } from './recent-visits-storage';

const PORTALS = {
  id: 1,
  name: 'Customer portals',
  owner: 'admin',
  externalRef: 'crm-4412',
  domainCount: 10_000,
  matchedDomain: null as string | null,
  matchedDomainCount: 0,
};
const ORDER_API = {
  ...PORTALS,
  id: 3,
  name: 'Order API',
  externalRef: 'orders-01',
  domainCount: 1,
};
const UPSTREAMS = [
  { id: 1, name: 'order-api', targets: ['backend:8080'], matchedTarget: null },
  { id: 2, name: 'billing', targets: ['10.0.3.12:9000'], matchedTarget: '10.0.3.12:9000' },
];
const ALICE = {
  id: 2,
  name: 'alice',
  role: 'USER',
  enabled: false,
  createdAt: '2026-09-02T00:00:00Z',
};

function group(items: JsonBodyType[], hasMore = false) {
  return { items, hasMore };
}

const NOTHING = { sites: group([]), upstreams: group([]), users: group([]) };

/** 每个关键字的结果。没有列出的什么也找不到 */
const RESULTS: Record<string, JsonBodyType> = {
  'tenant-01234': {
    ...NOTHING,
    sites: group([
      { ...PORTALS, matchedDomain: 'tenant-01234.portal.example.net', matchedDomainCount: 1 },
    ]),
  },
  portal: {
    ...NOTHING,
    sites: group(
      [
        {
          ...PORTALS,
          matchedDomain: 'tenant-00000.portal.example.net',
          matchedDomainCount: 10_000,
        },
      ],
      true,
    ),
  },
  order: { ...NOTHING, sites: group([ORDER_API]), upstreams: group([UPSTREAMS[0]!]) },
  '9000': { ...NOTHING, upstreams: group([UPSTREAMS[1]!], true) },
  ali: { ...NOTHING, users: group([ALICE], true) },
  a: { sites: group([ORDER_API]), upstreams: group([]), users: null },
};

let requested: string[] = [];

beforeEach(() => {
  requested = [];
  server.use(
    http.get('*/api/v1/*', ({ request }) => {
      const url = new URL(request.url);
      const path = url.pathname.replace('/api/v1', '');
      requested.push(`${path}${url.search}`);
      if (path === '/search') {
        return apiSuccess(RESULTS[url.searchParams.get('q') ?? ''] ?? NOTHING);
      }
      if (path === '/upstreams/2') {
        return apiSuccess({ id: 2, name: 'billing', targets: ['10.0.3.12:9000'] });
      }
      return apiFailure(404, 'NOT_FOUND');
    }),
  );
});

async function openPalette(user: ReturnType<typeof userEvent.setup>) {
  await user.keyboard('{Control>}k{/Control}');
  const input = await screen.findByRole('combobox');
  await waitFor(() => expect(input).toHaveFocus());
  return input;
}

describe('CommandPaletteLauncher', () => {
  it('停止输入后只请求一次搜索,不加载完整的列表;只有域名匹配时打开域名页并搜索这个域名', async () => {
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />);
    const input = await openPalette(user);
    await user.type(input, 'TENANT-01234');

    const dialog = screen.getByRole('dialog', { name: 'Search' });
    const option = await within(dialog).findByRole('menuitem', { name: /Customer portals/ });
    expect(option).toHaveTextContent('tenant-01234.portal.example.net');
    expect(input).toHaveAttribute('aria-activedescendant', option.id);
    expect(requested).toEqual(['/search?q=tenant-01234&limit=8']);

    await user.keyboard('{Enter}');
    await waitFor(() => expect(router.state.location.pathname).toBe('/sites/1/domains'));
    expect(router.state.location.search).toBe('?q=tenant-01234.portal.example.net');
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument());
  });

  it('名称也匹配时打开概览,同时显示匹配到的域名和数量', async () => {
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />);
    await user.type(await openPalette(user), 'portal');
    const option = await screen.findByRole('menuitem', { name: /Customer portals/ });
    expect(option).toHaveTextContent('tenant-00000.portal.example.net and 9,999 more');
    await user.click(option);
    await waitFor(() => expect(router.state.location.pathname).toBe('/sites/1'));
  });

  it('还有更多结果时,跳到对应的列表并带上关键字', async () => {
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />);
    await user.type(await openPalette(user), 'portal');
    await user.click(await screen.findByRole('menuitem', { name: 'Show all matches in Sites' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/sites'));
    expect(router.state.location.search).toBe('?q=portal');

    await user.type(await openPalette(user), 'ali');
    expect(await screen.findByRole('menuitem', { name: /alice/ })).toHaveTextContent('Disabled');
    await user.click(await screen.findByRole('menuitem', { name: 'Show all matches in Users' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/users'));
    expect(router.state.location.search).toBe('?q=ali');
  });

  it('上下键选择;后端按地址也能找到', async () => {
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />);
    const input = await openPalette(user);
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
    // 上一个关键字的结果不会留在新的关键字下面
    expect(screen.queryByRole('menuitem', { name: /Order API/ })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('menuitem', { name: /billing/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/upstreams'));
  });

  it('没有结果时说明;Esc 关闭', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CommandPaletteLauncher />);
    const input = await openPalette(user);
    expect(await screen.findByRole('menuitem', { name: /New site/ })).toBeInTheDocument();
    await user.type(input, 'zzzz');
    expect(await screen.findByText('No results for “zzzz”')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('combobox')).not.toBeInTheDocument());
  });

  it('搜索失败时提示,页面和操作仍然可以用', async () => {
    server.use(http.get('*/api/v1/search', () => apiFailure(500, 'INTERNAL_ERROR')));
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />);
    await user.type(await openPalette(user), 'audit');
    expect(
      await screen.findByText(
        'Couldn’t search sites, upstreams and users. Pages and commands still work.',
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: /Audit Logs/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/audit-logs'));
  });

  it('最近访问逐个读取名称,已经不存在的不显示;普通用户不读取用户', async () => {
    recordRecentVisit({ kind: 'user', id: 5 });
    recordRecentVisit({ kind: 'site', id: 99 });
    recordRecentVisit({ kind: 'upstream', id: 2 });
    const user = userEvent.setup();
    renderWithProviders(<CommandPaletteLauncher />, { user: REGULAR_USER });
    await openPalette(user);
    expect(await screen.findByRole('menuitem', { name: /billing/ })).toBeInTheDocument();
    expect(requested.sort()).toEqual(['/sites/99', '/upstreams/2']);
  });

  it('普通用户没有用户这一类,也看不到管理员的页面和操作', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CommandPaletteLauncher />, { user: REGULAR_USER });
    await user.type(await openPalette(user), 'a');
    await screen.findByRole('menuitem', { name: /Order API/ });

    expect(screen.queryByRole('menuitem', { name: /Audit Logs/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Register upstream/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Users')).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /API Keys/ })).toBeInTheDocument();
  });

  it('切换主题和语言', async () => {
    const user = userEvent.setup();
    const { router } = renderWithProviders(<CommandPaletteLauncher />, { path: '/sites?q=x' });
    await user.type(await openPalette(user), 'language');
    await user.click(await screen.findByRole('menuitem', { name: /Switch language to 简体中文/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/zh-CN/sites'));
    expect(router.state.location.search).toBe('?q=x');
  });
});

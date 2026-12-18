import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { apiSuccess, REGULAR_USER } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderWithProviders } from '@/test/render-with-providers';

import { OverviewDashboard } from './overview-dashboard';

const OVERVIEW = {
  sites: 3,
  domains: 1251,
  upstreams: 2,
  certificates: {
    active: 1242,
    pending: 5,
    failed: 3,
    expired: 1,
    renewalFailing: 1,
    waitingDns: 3,
  },
};

function certificate(
  id: number,
  domain: string,
  state: string,
  lastError: string | null,
  siteId = 1,
  siteName = 'Customer portals',
) {
  return {
    id,
    siteId,
    siteName,
    owner: 'admin',
    domain,
    state,
    expiresAt: null,
    nextAttemptAt: null,
    lastError,
  };
}

let requestedPaths: string[] = [];

beforeEach(() => {
  requestedPaths = [];
  server.use(
    http.get('*/api/v1/overview', () => apiSuccess(OVERVIEW)),
    // 接口按绑定的先后倒序返回,不按严重程度
    http.get('*/api/v1/certificates', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname + new URL(request.url).search);
      return apiSuccess([
        certificate(9, 'beta.portal.example.net', 'PENDING', 'DNS 未解析'),
        certificate(8, 'shop.example.org', 'FAILED', 'NXDOMAIN'),
        certificate(7, 'globex.portal.example.net', 'ACTIVE', 'renew failed'),
        certificate(6, 'legacy.portal.example.net', 'EXPIRED', null),
      ]);
    }),
    http.get('*/api/v1/audit-logs', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname);
      return apiSuccess([]);
    }),
    http.get('*/api/v1/system/status', ({ request }) => {
      requestedPaths.push(new URL(request.url).pathname);
      return apiSuccess({
        kongReachable: true,
        inSync: true,
        acme: { enabled: true, directory: 'acme://letsencrypt.org' },
        adminDomain: null,
      });
    }),
  );
});

describe('OverviewDashboard', () => {
  it('管理员:整个网关的数量;需要处理的总数由四项相加,已经加载的按严重程度排序', async () => {
    renderWithProviders(<OverviewDashboard />);

    expect(await screen.findByText('Scope: entire gateway')).toBeInTheDocument();
    expect(await screen.findByText('8 items')).toBeInTheDocument();
    const table = (await screen.findByText('legacy.portal.example.net')).closest('table');
    if (!table) {
      throw new Error('没有找到需要处理的证书表格');
    }
    const domains = within(table)
      .getAllByRole('row')
      .slice(1)
      .map((row) => within(row).getAllByRole('cell')[0]?.textContent);
    expect(domains).toEqual([
      'legacy.portal.example.net',
      'shop.example.org',
      'beta.portal.example.net',
      'globex.portal.example.net',
    ]);
    // 全部属于同一个站点,可以到站点里统一处理
    expect(screen.getByRole('link', { name: /View all 4 in Customer portals/ })).toHaveAttribute(
      'href',
      '/sites/1/domains?status=attention',
    );
    expect(requestedPaths).toContain('/api/v1/certificates?attention=true&limit=20');

    expect(await screen.findByText('Recent activity')).toBeInTheDocument();
    expect(await screen.findByText('System health')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Register upstream/ })).toBeInTheDocument();
  });

  it('普通用户:说明范围是自己的站点,不请求操作日志和系统状态', async () => {
    renderWithProviders(<OverviewDashboard />, { user: REGULAR_USER });

    expect(await screen.findByText('Scope: your sites')).toBeInTheDocument();
    await screen.findByRole('table');
    expect(screen.queryByText('Recent activity')).not.toBeInTheDocument();
    expect(screen.queryByText('System health')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Register upstream/ })).not.toBeInTheDocument();
    expect(requestedPaths).not.toContain('/api/v1/audit-logs');
    expect(requestedPaths).not.toContain('/api/v1/system/status');
  });

  it('还没有站点时显示三步引导;普通用户不能登记后端', async () => {
    server.use(
      http.get('*/api/v1/overview', () =>
        apiSuccess({ ...OVERVIEW, sites: 0, domains: 0, upstreams: 0 }),
      ),
    );
    renderWithProviders(<OverviewDashboard />, { user: REGULAR_USER });

    expect(await screen.findByRole('heading', { name: 'Set up your gateway' })).toBeInTheDocument();
    expect(screen.getByText('Only admins can register upstreams.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Check system status' })).not.toBeInTheDocument();
  });

  it('证书都正常时说明一切正常', async () => {
    server.use(
      http.get('*/api/v1/overview', () =>
        apiSuccess({
          ...OVERVIEW,
          certificates: {
            active: 1251,
            pending: 0,
            failed: 0,
            expired: 0,
            renewalFailing: 0,
            waitingDns: 0,
          },
        }),
      ),
      http.get('*/api/v1/certificates', () => apiSuccess([])),
    );
    renderWithProviders(<OverviewDashboard />);
    expect(await screen.findByText('All clear')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/items$/)).not.toBeInTheDocument());
  });
});

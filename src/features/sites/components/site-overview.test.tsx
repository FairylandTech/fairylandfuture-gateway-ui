import { screen, within } from '@testing-library/react';
import { http, type JsonBodyType } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';

import { apiFailure, apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';
import { renderWithProviders } from '@/test/render-with-providers';

import type { Site } from '../model/site';
import { SiteOverview } from './site-overview';

/** 旧字段都是空的:设置全部来自站点和全局 */
const SITE: Site = {
  id: 1,
  name: 'Order API',
  owner: 'admin',
  domains: ['api.example.com'],
  forceHttps: true,
  ipAllow: [],
  ipDeny: [],
  rules: [
    {
      ruleId: 11,
      type: 'PROXY',
      path: '/api/',
      upstream: 'order-api',
      websocket: true,
      readTimeout: null,
      requireKey: false,
      rateLimit: null,
    },
    {
      ruleId: 12,
      type: 'PROXY',
      path: '/public/',
      upstream: 'order-api',
      websocket: false,
      readTimeout: null,
      requireKey: false,
      rateLimit: null,
    },
  ],
  currentRelease: null,
  externalRef: null,
  createdAt: '2026-10-08T03:02:00Z',
  updatedAt: '2026-12-18T06:32:00Z',
};

function plugin(name: string, source: string, config: JsonBodyType = null) {
  return {
    name,
    mode: 'INHERIT',
    enabled: config !== null,
    source,
    enforced: false,
    ...(config === null ? {} : { config }),
  };
}

function effective(ruleId: number, path: string, plugins: JsonBodyType[]) {
  return apiSuccess({ siteId: 1, ruleId, path, type: 'PROXY', plugins, rateLimitBy: 'KEY' });
}

beforeEach(() => {
  server.use(
    http.get('*/api/v1/sites/1/certificates', () => apiSuccess([])),
    http.get('*/api/v1/sites/1/rules/11/plugins/effective', () =>
      effective(11, '/api/', [
        plugin('key-auth', 'SITE', {}),
        plugin('rate-limiting', 'GLOBAL', { second: 100 }),
        plugin('cors', 'NONE'),
      ]),
    ),
    http.get('*/api/v1/sites/1/rules/12/plugins/effective', () =>
      effective(12, '/public/', [
        plugin('key-auth', 'RULE'),
        plugin('rate-limiting', 'GLOBAL', { second: 100 }),
        plugin('cors', 'NONE'),
      ]),
    ),
  );
});

function findItem(label: string) {
  return screen
    .findByRole('rowheader', { name: label })
    .catch(() => screen.findByText(label))
    .then((element) => within(element.closest<HTMLElement>('tr') ?? element.parentElement!));
}

describe('SiteOverview 的访问控制', () => {
  it('按最终结果显示,包括从站点和全局继承的', async () => {
    renderWithProviders(<SiteOverview site={SITE} releaseCard={null} accessKeyCount={0} />);
    const key = await findItem('Access key');
    expect(key.getByText('On 1 of 2 rules')).toBeInTheDocument();
    expect(key.getByText(/from the site/)).toBeInTheDocument();
    expect(key.getByText(/no access keys yet/)).toBeInTheDocument();
    const limit = await findItem('Rate limit');
    expect(limit.getByText('On all 2 rules')).toBeInTheDocument();
    expect(limit.getByText(/from the gateway/)).toBeInTheDocument();
    expect(limit.getByText('100 per second')).toBeInTheDocument();
    expect((await findItem('Cross-origin access (CORS)')).getByText('Off')).toBeInTheDocument();
  });

  it('有一条规则读取失败时说明并可以重试,不显示不完整的结果', async () => {
    server.use(
      http.get('*/api/v1/sites/1/rules/12/plugins/effective', () =>
        apiFailure(500, 'INTERNAL_ERROR'),
      ),
    );
    renderWithProviders(<SiteOverview site={SITE} releaseCard={null} accessKeyCount={1} />);
    expect(await screen.findByRole('button', { name: /Try again|Retry/ })).toBeInTheDocument();
    expect(screen.queryByText('On all 2 rules')).not.toBeInTheDocument();
  });
});

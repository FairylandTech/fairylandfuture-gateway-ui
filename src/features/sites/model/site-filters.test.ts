import { describe, expect, it } from 'vitest';

import type { Site } from './site';
import {
  DEFAULT_SITE_FILTERS,
  filterSites,
  indexSites,
  parseSiteFilters,
  serializeSiteFilters,
} from './site-filters';

function site(id: number, name: string, overrides: Partial<Site> = {}): Site {
  return {
    id,
    name,
    owner: 'admin',
    domains: [],
    forceHttps: true,
    ipAllow: [],
    ipDeny: [],
    rules: [
      {
        ruleId: 1,
        type: 'STATIC',
        path: '/',
        spaFallback: false,
        stripPrefix: true,
        rateLimit: null,
      },
    ],
    currentRelease: null,
    externalRef: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

const SITES = [
  site(1, 'Customer portals', {
    externalRef: 'crm-4412',
    domains: ['acme.portal.example.net', 'globex.portal.example.net', 'xn--fsqu00a.example.com'],
    ipDeny: ['198.51.100.0/24'],
  }),
  site(2, 'Marketing site', {
    domains: ['www.example.com', 'example.com'],
    updatedAt: '2026-12-11T09:20:00Z',
  }),
  site(3, 'Order API', {
    owner: 'alice',
    domains: ['api.example.com'],
    rules: [
      {
        ruleId: 2,
        type: 'PROXY',
        path: '/',
        upstream: 'order-api',
        websocket: false,
        requireKey: true,
        readTimeout: null,
        rateLimit: null,
      },
    ],
    updatedAt: '2026-12-18T13:58:00Z',
  }),
];

describe('filterSites', () => {
  const index = indexSites(SITES);

  it('按名称、外部标识、域名搜索,不区分大小写', () => {
    expect(
      filterSites(index, { ...DEFAULT_SITE_FILTERS, query: 'ORDER' }).map((match) => match.site.id),
    ).toEqual([3]);
    expect(
      filterSites(index, { ...DEFAULT_SITE_FILTERS, query: 'crm-44' }).map(
        (match) => match.site.id,
      ),
    ).toEqual([1]);
  });

  it('按域名匹配到的结果是所属的站点,显示匹配到的域名,一个站点只出现一次', () => {
    const matches = filterSites(index, { ...DEFAULT_SITE_FILTERS, query: 'portal.example' });
    expect(matches).toHaveLength(1);
    expect(matches[0]).toMatchObject({
      matchedDomains: ['acme.portal.example.net', 'globex.portal.example.net'],
      matchedDomainCount: 2,
    });
  });

  it('国际化域名按 punycode 匹配', () => {
    expect(filterSites(index, { ...DEFAULT_SITE_FILTERS, query: 'xn--fsqu00a' })).toHaveLength(1);
  });

  it('按规则类型、访问控制、所有者筛选', () => {
    const ids = (filters: Partial<typeof DEFAULT_SITE_FILTERS>) =>
      filterSites(index, { ...DEFAULT_SITE_FILTERS, ...filters }).map((match) => match.site.id);
    expect(ids({ ruleType: 'PROXY' })).toEqual([3]);
    expect(ids({ access: 'with' })).toEqual([1, 3]);
    expect(ids({ access: 'without' })).toEqual([2]);
    expect(ids({ owner: 'alice' })).toEqual([3]);
  });

  it('按名称或修改时间排序', () => {
    expect(filterSites(index, DEFAULT_SITE_FILTERS).map((match) => match.site.id)).toEqual([
      1, 2, 3,
    ]);
    expect(
      filterSites(index, { ...DEFAULT_SITE_FILTERS, sort: 'modified' }).map(
        (match) => match.site.id,
      ),
    ).toEqual([3, 2, 1]);
  });

  it('1.6 万个域名时搜索足够快', () => {
    const many = Array.from({ length: 200 }, (_, siteIndex) =>
      site(siteIndex, `Site ${String(siteIndex)}`, {
        domains: Array.from(
          { length: 80 },
          (__, domainIndex) => `d${String(domainIndex)}.s${String(siteIndex)}.example.com`,
        ),
      }),
    );
    const bigIndex = indexSites(many);
    const started = performance.now();
    const matches = filterSites(bigIndex, { ...DEFAULT_SITE_FILTERS, query: 'd79.s199.' });
    expect(matches).toHaveLength(1);
    expect(performance.now() - started).toBeLessThan(100);
  });
});

describe('筛选条件和地址', () => {
  it('默认值不写进地址,不认识的值按默认处理', () => {
    const filters = {
      ...DEFAULT_SITE_FILTERS,
      query: 'api',
      ruleType: 'PROXY' as const,
      owner: 'alice',
    };
    const params = serializeSiteFilters(filters);
    expect(params.toString()).toBe('q=api&type=PROXY&owner=alice');
    expect(parseSiteFilters(params)).toEqual(filters);
    expect(parseSiteFilters(new URLSearchParams('type=FTP&access=maybe&sort=x'))).toEqual(
      DEFAULT_SITE_FILTERS,
    );
  });
});

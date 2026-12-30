import type { Page, Route } from '@playwright/test';

import { PLUGIN_CATALOG } from '../../src/test/plugin-catalog';
import {
  MockPlugins,
  type MockPluginRequest,
  type MockPluginRule,
  type MockTarget,
} from './mock-plugins';

/**
 * 端到端测试用的假网关:在浏览器里拦截 /api/v1/ 的请求,用内存里的数据回答。
 * 返回格式、错误码和权限与 manager 一致,只实现测试用得到的部分。
 */

export interface MockUser {
  id: number;
  name: string;
  role: 'ADMIN' | 'USER';
}

export const ADMIN = { id: 1, name: 'admin', role: 'ADMIN' } satisfies MockUser;
export const ALICE = { id: 2, name: 'alice', role: 'USER' } satisfies MockUser;

/** 假网关接受的密钥 */
export const KEYS: Record<string, MockUser> = {
  gwk_admin_e2e_key: ADMIN,
  gwk_alice_e2e_key: ALICE,
};

interface MockRule extends MockPluginRule {
  upstream?: string;
  websocket?: boolean;
  readTimeout?: number;
  spaFallback?: boolean;
  stripPrefix?: boolean;
}

interface MockSite {
  id: number;
  name: string;
  owner: string;
  domains: string[];
  forceHttps: boolean;
  rules: MockRule[];
  currentRelease: number | null;
  externalRef: string | null;
  createdAt: string;
  updatedAt: string;
}

interface MockCertificate {
  domain: string;
  state: 'PENDING' | 'ACTIVE' | 'FAILED' | 'EXPIRED';
  expiresAt: string | null;
  nextAttemptAt: string | null;
  lastError: string | null;
}

interface MockRelease {
  number: number;
  size: number;
  fileCount: number;
  sha256: string;
  current: boolean;
  createdAt: string;
}

export interface MockGatewayState {
  /** 为 true 时任何请求都返回 401,用来模拟密钥失效 */
  isKeyRevoked: boolean;
  /** 收到的请求,用来检查有没有发请求、密钥有没有出现在地址里 */
  requests: { method: string; url: string; authorization: string | null }[];
  sites: MockSite[];
  plugins: MockPlugins;
  certificates: Map<number, MockCertificate[]>;
  releases: Map<number, MockRelease[]>;
  keys: Map<number, { id: number; name: string; prefix: string; createdAt: string }[]>;
  upstreams: { id: number; name: string; targets: string[] }[];
  users: (MockUser & { enabled: boolean; createdAt: string })[];
  apiKeys: MockApiKey[];
  auditLogs: {
    id: number;
    createdAt: string;
    user: string;
    method: string;
    path: string;
    status: number;
    detail: string | null;
    ip: string;
  }[];
}

interface MockApiKey {
  id: number;
  userId: number;
  name: string;
  prefix: string;
  createdAt: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
}

/** 新建的 API Key 的完整内容 */
export const NEW_API_KEY = 'gwk_e2eCreatedKey0123456789abcdef';

const DAY_MS = 24 * 60 * 60 * 1000;

function createAuditLogs(count: number): MockGatewayState['auditLogs'] {
  const users = ['admin', 'alice', 'bob'];
  const methods = ['POST', 'PUT', 'DELETE'];
  const statuses = [200, 201, 204, 409, 502];
  return Array.from({ length: count }, (_, index) => {
    const id = count - index;
    return {
      id,
      createdAt: new Date(Date.parse(NOW) - index * 60_000).toISOString(),
      user: users[index % users.length] ?? 'admin',
      method: methods[index % methods.length] ?? 'POST',
      path: `/api/v1/sites/${String(id)}/domains`,
      status: statuses[index % statuses.length] ?? 200,
      detail: index % 4 === 0 ? null : `站点 ${String(id)}`,
      ip: '203.0.113.5',
    };
  });
}

const NOW = '2026-12-18T06:32:00Z';
/** 域名已被别的用户的站点占用,增加时返回 conflict */
export const TAKEN_DOMAIN = 'taken.example.com';

function portalDomains(count: number): string[] {
  const named = [
    'acme.portal.example.net',
    'globex.portal.example.net',
    'legacy.portal.example.net',
    'shop.example.org',
  ];
  return [
    ...named,
    ...Array.from(
      { length: count - named.length },
      (_, index) => `tenant-${String(index + 1).padStart(4, '0')}.portal.example.net`,
    ),
  ];
}

function createState(): MockGatewayState {
  const portal = portalDomains(1248);
  const sites: MockSite[] = [
    {
      id: 1,
      name: 'Customer portals',
      owner: 'admin',
      domains: portal,
      forceHttps: true,
      rules: [
        { ruleId: 1, path: '/', type: 'STATIC', spaFallback: true, stripPrefix: true },
        {
          ruleId: 2,
          path: '/api/',
          type: 'PROXY',
          upstream: 'order-api',
          websocket: false,
        },
      ],
      currentRelease: 7,
      externalRef: 'crm-4412',
      createdAt: '2026-10-08T03:02:00Z',
      updatedAt: NOW,
    },
    {
      id: 2,
      name: 'Marketing site',
      owner: 'admin',
      domains: ['www.example.com', 'example.com'],
      forceHttps: true,
      rules: [{ ruleId: 3, path: '/', type: 'STATIC', spaFallback: false, stripPrefix: true }],
      currentRelease: null,
      externalRef: 'mkt-web',
      createdAt: '2026-11-01T01:00:00Z',
      updatedAt: '2026-12-11T01:20:00Z',
    },
    {
      id: 3,
      name: 'Order API',
      owner: 'alice',
      domains: ['api.example.com', TAKEN_DOMAIN],
      forceHttps: true,
      rules: [
        {
          ruleId: 4,
          path: '/',
          type: 'PROXY',
          upstream: 'order-api',
          websocket: false,
        },
      ],
      currentRelease: null,
      externalRef: 'orders-01',
      createdAt: '2026-11-03T01:00:00Z',
      updatedAt: '2026-12-18T05:58:00Z',
    },
  ];
  const [portals, , orders] = sites;
  const plugins = new MockPlugins();
  const override = (config: Record<string, unknown>): MockPluginRequest => ({
    mode: 'OVERRIDE',
    config,
  });
  plugins.save(
    { level: 'SITE', siteId: 1 },
    'ip-restriction',
    override({ deny: ['198.51.100.0/24'] }),
  );
  const apiRule: MockTarget = { level: 'RULE', siteId: 1, rule: portals!.rules[1]! };
  plugins.save(apiRule, 'key-auth', override({}));
  plugins.save(apiRule, 'rate-limiting', override({ second: 10, minute: 300 }));
  plugins.save(
    { level: 'SITE', siteId: orders!.id },
    'ip-restriction',
    override({ allow: ['203.0.113.0/24'] }),
  );
  const certificates = new Map<number, MockCertificate[]>();
  certificates.set(
    1,
    portal.map((domain, index) => {
      if (domain === 'legacy.portal.example.net') {
        return {
          domain,
          state: 'EXPIRED',
          expiresAt: '2026-12-02T00:00:00Z',
          nextAttemptAt: NOW,
          lastError: 'DNS problem: SERVFAIL looking up A for legacy.portal.example.net',
        };
      }
      if (domain === 'shop.example.org') {
        return {
          domain,
          state: 'FAILED',
          expiresAt: null,
          nextAttemptAt: NOW,
          lastError: 'DNS problem: NXDOMAIN looking up A for shop.example.org',
        };
      }
      if (domain === 'globex.portal.example.net') {
        return {
          domain,
          state: 'ACTIVE',
          expiresAt: '2027-01-04T00:00:00Z',
          nextAttemptAt: NOW,
          lastError: 'DNS problem: NXDOMAIN looking up A for globex.portal.example.net',
        };
      }
      if (index === 7) {
        return {
          domain,
          state: 'PENDING',
          expiresAt: null,
          nextAttemptAt: NOW,
          lastError: '域名解析到 198.51.100.7,期望 203.0.113.10',
        };
      }
      if (index % 250 === 7) {
        return { domain, state: 'PENDING', expiresAt: null, nextAttemptAt: NOW, lastError: null };
      }
      return {
        domain,
        state: 'ACTIVE',
        expiresAt: '2027-03-02T00:00:00Z',
        nextAttemptAt: '2027-02-01T00:00:00Z',
        lastError: null,
      };
    }),
  );
  certificates.set(
    2,
    sites[1]!.domains.map((domain) => ({
      domain,
      state: 'ACTIVE',
      expiresAt: '2027-03-02T00:00:00Z',
      nextAttemptAt: null,
      lastError: null,
    })),
  );
  certificates.set(
    3,
    sites[2]!.domains.map((domain) => ({
      domain,
      state: 'ACTIVE',
      expiresAt: '2027-03-02T00:00:00Z',
      nextAttemptAt: null,
      lastError: null,
    })),
  );
  const releases = new Map<number, MockRelease[]>();
  releases.set(1, [
    {
      number: 7,
      size: 4_400_000,
      fileCount: 312,
      sha256: '9f2c'.padEnd(60, '0') + 'e41a',
      current: true,
      createdAt: '2026-12-16T02:12:00Z',
    },
    {
      number: 6,
      size: 4_300_000,
      fileCount: 309,
      sha256: '51ad'.padEnd(60, '1') + '7c03',
      current: false,
      createdAt: '2026-12-09T08:40:00Z',
    },
  ]);
  const keys = new Map<number, { id: number; name: string; prefix: string; createdAt: string }[]>();
  keys.set(1, [
    { id: 1, name: 'mobile-app', prefix: 'gsk_7Qm2', createdAt: '2026-11-04T02:20:00Z' },
  ]);
  return {
    isKeyRevoked: false,
    requests: [],
    sites,
    plugins,
    certificates,
    releases,
    keys,
    upstreams: [
      { id: 1, name: 'order-api', targets: ['backend:8080'] },
      { id: 2, name: 'billing', targets: ['10.0.3.12:9000', '10.0.3.13:9000'] },
      // 数量超过搜索接口一次返回的上限
      ...Array.from({ length: 9 }, (_, index) => ({
        id: index + 3,
        name: `worker-${String(index + 1)}`,
        targets: [`worker-${String(index + 1)}:8080`],
      })),
    ],
    users: [
      { ...ADMIN, enabled: true, createdAt: '2026-08-14T00:00:00Z' },
      { ...ALICE, enabled: true, createdAt: '2026-09-02T00:00:00Z' },
      { id: 3, name: 'bob', role: 'USER', enabled: false, createdAt: '2026-09-17T00:00:00Z' },
    ],
    apiKeys: [
      // 与登录用的 gwk_admin_e2e_key 开头相同,是“当前登录”的那一个
      {
        id: 1,
        userId: 1,
        name: 'laptop',
        prefix: 'gwk_admin_',
        createdAt: '2026-11-02T00:00:00Z',
        expiresAt: null,
        lastUsedAt: new Date().toISOString(),
      },
      {
        id: 2,
        userId: 1,
        name: 'ci-deploy',
        prefix: 'gwk_x81b0a',
        createdAt: '2026-09-28T00:00:00Z',
        expiresAt: new Date(Date.now() + 5 * DAY_MS).toISOString(),
        lastUsedAt: '2026-12-17T01:14:00Z',
      },
      {
        id: 3,
        userId: 1,
        name: 'old-script',
        prefix: 'gwk_Q0pz1c',
        createdAt: '2025-12-01T00:00:00Z',
        expiresAt: '2026-12-01T00:00:00Z',
        lastUsedAt: '2026-11-30T14:41:00Z',
      },
      {
        id: 4,
        userId: 1,
        name: 'backup-cron',
        prefix: 'gwk_m4Tt9e',
        createdAt: '2026-12-10T00:00:00Z',
        expiresAt: null,
        lastUsedAt: null,
      },
      {
        id: 5,
        userId: 2,
        name: 'alice-laptop',
        prefix: 'gwk_alice_',
        createdAt: '2026-09-02T00:00:00Z',
        expiresAt: '2027-09-02T00:00:00Z',
        lastUsedAt: '2026-12-18T06:32:00Z',
      },
    ],
    auditLogs: createAuditLogs(230),
  };
}

function respond(route: Route, data: unknown, status = 200) {
  if (status === 204) {
    return route.fulfill({ status: 204 });
  }
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: { 'X-Trace-Id': 'e2e-trace' },
    body: JSON.stringify({ code: status, message: '成功', data, traceId: 'e2e-trace' }),
  });
}

function failure(
  route: Route,
  status: number,
  errorCode: string,
  details?: Record<string, unknown>,
) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify({
      code: status,
      message: '出错了',
      data: null,
      traceId: 'e2e-trace',
      errorCode,
      ...(details ? { details } : {}),
    }),
  });
}

/** 跨站点的证书,每个域名一条。编号按绑定的先后递增 */
function siteCertificates(state: MockGatewayState, sites: MockSite[]) {
  return sites.flatMap((site) => {
    const byDomain = new Map(
      (state.certificates.get(site.id) ?? []).map((item) => [item.domain, item]),
    );
    return site.domains.map((domain, index) => ({
      id: site.id * 100_000 + index,
      siteId: site.id,
      siteName: site.name,
      owner: site.owner,
      ...(byDomain.get(domain) ?? {
        domain,
        state: 'PENDING' as const,
        expiresAt: null,
        nextAttemptAt: null,
        lastError: null,
      }),
    }));
  });
}

interface MockRuleInput extends Omit<MockRule, 'ruleId'> {
  ruleId?: number;
  requireKey?: boolean;
  rateLimit?: Record<string, number>;
  initialPlugins?: Record<string, MockPluginRequest>;
}

interface MockSiteInput {
  name: string;
  domains: string[];
  forceHttps?: boolean;
  ipAllow?: string[];
  ipDeny?: string[];
  preservePlugins?: boolean;
  initialPlugins?: Record<string, MockPluginRequest>;
  owner?: string;
  externalRef?: string;
  rules: MockRuleInput[];
}

/** 旧的访问控制字段只反映这一层的覆盖,继承来的和禁用的都显示为空 */
function toSiteResponse(state: MockGatewayState, site: MockSite) {
  const readConfig = (target: MockTarget, name: string) => state.plugins.find(target, name)?.config;
  const ip = readConfig({ level: 'SITE', siteId: site.id }, 'ip-restriction');
  return {
    ...site,
    ipAllow: ip?.allow ?? [],
    ipDeny: ip?.deny ?? [],
    rules: site.rules.map((rule) => {
      const target: MockTarget = { level: 'RULE', siteId: site.id, rule };
      const rateLimit = readConfig(target, 'rate-limiting');
      return {
        ...rule,
        ...(rule.type === 'PROXY'
          ? { requireKey: readConfig(target, 'key-auth') !== undefined }
          : {}),
        ...(rateLimit ? { rateLimit } : {}),
      };
    }),
  };
}

/** 只保存规则自己的字段。旧的访问控制字段和初始插件另外保存 */
function toStoredRule(input: MockRuleInput, ruleId: number): MockRule {
  return {
    ruleId,
    path: input.path,
    type: input.type,
    upstream: input.upstream,
    websocket: input.websocket,
    readTimeout: input.readTimeout,
    spaFallback: input.spaFallback,
    stripPrefix: input.stripPrefix,
  };
}

function usesLegacyFields(input: MockSiteInput): boolean {
  return (
    input.ipAllow !== undefined ||
    input.ipDeny !== undefined ||
    input.rules.some((rule) => rule.requireKey !== undefined || rule.rateLimit !== undefined)
  );
}

function usesInitialPlugins(input: MockSiteInput): boolean {
  const hasPlugins = (item?: Record<string, unknown>) => Object.keys(item ?? {}).length > 0;
  return (
    hasPlugins(input.initialPlugins) || input.rules.some((rule) => hasPlugins(rule.initialPlugins))
  );
}

/** 旧字段有值时保存为覆盖,没有值时恢复继承,已有的禁用不变 */
function saveLegacyFields(state: MockGatewayState, site: MockSite, input: MockSiteInput) {
  const replace = (target: MockTarget, name: string, config: Record<string, unknown> | null) => {
    if (config) {
      state.plugins.save(target, name, { mode: 'OVERRIDE', config });
    } else if (state.plugins.find(target, name)?.mode === 'OVERRIDE') {
      state.plugins.save(target, name, { mode: 'INHERIT' });
    }
  };
  const lists = {
    ...(input.ipAllow?.length ? { allow: input.ipAllow } : {}),
    ...(input.ipDeny?.length ? { deny: input.ipDeny } : {}),
  };
  replace(
    { level: 'SITE', siteId: site.id },
    'ip-restriction',
    Object.keys(lists).length > 0 ? lists : null,
  );
  site.rules.forEach((rule, index) => {
    const target: MockTarget = { level: 'RULE', siteId: site.id, rule };
    replace(target, 'key-auth', input.rules[index]?.requireKey ? {} : null);
    replace(target, 'rate-limiting', input.rules[index]?.rateLimit ?? null);
  });
}

function saveInitialPlugins(
  state: MockGatewayState,
  target: MockTarget,
  initial: Record<string, MockPluginRequest> | undefined,
) {
  for (const [name, request] of Object.entries(initial ?? {})) {
    state.plugins.save(target, name, request);
  }
}

/**
 * 提交的规则对应原有的规则,与 manager 的 RuleMatches 相同:先按编号,再按完全相同的路径,都没有的是新规则。
 * 编号不属于这个站点时返回那个编号。
 */
function matchRules(
  state: MockGatewayState,
  existing: MockRule[],
  inputs: MockRuleInput[],
): { rules: MockRule[] } | { unknownRuleId: number } {
  const used = new Set<number>();
  for (const { ruleId } of inputs) {
    if (ruleId !== undefined) {
      if (used.has(ruleId) || !existing.some((rule) => rule.ruleId === ruleId)) {
        return { unknownRuleId: ruleId };
      }
      used.add(ruleId);
    }
  }
  let nextRuleId = Math.max(0, ...state.sites.flatMap((s) => s.rules.map((r) => r.ruleId))) + 1;
  const rules = inputs.map((input): MockRule => {
    if (input.ruleId !== undefined) {
      return toStoredRule(input, input.ruleId);
    }
    const samePath = existing.find((rule) => !used.has(rule.ruleId) && rule.path === input.path);
    if (samePath) {
      used.add(samePath.ruleId);
      return toStoredRule(input, samePath.ruleId);
    }
    return toStoredRule(input, nextRuleId++);
  });
  return { rules };
}

function isValidDomain(domain: string): boolean {
  return /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]*$/.test(domain);
}

async function handle(route: Route, state: MockGatewayState, user: MockUser): Promise<void> {
  const request = route.request();
  const method = request.method();
  const { pathname } = new URL(request.url());
  const path = pathname.replace(/^\/api\/v1/, '');
  const isAdmin = user.role === 'ADMIN';
  const visibleSites = () => state.sites.filter((site) => isAdmin || site.owner === user.name);
  const findSite = (id: string | undefined) =>
    visibleSites().find((site) => String(site.id) === id);
  const body = () => request.postDataJSON() as Record<string, unknown>;
  let match: RegExpExecArray | null;

  if (path === '/me' && method === 'GET') {
    return respond(route, user);
  }
  if (path === '/overview' && method === 'GET') {
    const counts = {
      active: 0,
      pending: 0,
      failed: 0,
      expired: 0,
      renewalFailing: 0,
      waitingDns: 0,
    };
    let domains = 0;
    for (const item of siteCertificates(state, visibleSites())) {
      domains += 1;
      const hasError = item.lastError !== null;
      if (item.state === 'ACTIVE') {
        counts.active += 1;
        counts.renewalFailing += hasError ? 1 : 0;
      } else if (item.state === 'PENDING') {
        counts.pending += 1;
        counts.waitingDns += hasError ? 1 : 0;
      } else if (item.state === 'FAILED') {
        counts.failed += 1;
      } else {
        counts.expired += 1;
      }
    }
    return respond(route, {
      sites: visibleSites().length,
      domains,
      upstreams: state.upstreams.length,
      certificates: counts,
    });
  }
  if (path === '/certificates' && method === 'GET') {
    const params = new URL(request.url()).searchParams;
    const limit = Number(params.get('limit') ?? '100');
    const before = params.get('before');
    const isAttentionOnly = params.get('attention') === 'true';
    const items = siteCertificates(state, visibleSites())
      .filter(
        (item) =>
          !isAttentionOnly ||
          item.state === 'FAILED' ||
          item.state === 'EXPIRED' ||
          item.lastError !== null,
      )
      // 新绑定的在前
      .sort((left, right) => right.id - left.id)
      .filter((item) => before === null || item.id < Number(before));
    return respond(route, items.slice(0, limit));
  }
  if (path === '/system/status' && method === 'GET') {
    return isAdmin
      ? respond(route, {
          kongReachable: true,
          inSync: true,
          acme: { enabled: true, directory: 'acme://letsencrypt.org' },
          adminDomain: null,
        })
      : failure(route, 403, 'FORBIDDEN');
  }
  if (path === '/upstreams' && method === 'GET') {
    return respond(route, state.upstreams);
  }
  if ((match = /^\/upstreams\/(\d+)$/.exec(path)) && method === 'GET') {
    const upstreamId = match[1];
    const upstream = state.upstreams.find((item) => String(item.id) === upstreamId);
    return upstream ? respond(route, upstream) : failure(route, 404, 'NOT_FOUND');
  }
  if (path === '/search' && method === 'GET') {
    const params = new URL(request.url()).searchParams;
    const query = (params.get('q') ?? '').trim().toLowerCase();
    const limit = Number(params.get('limit') ?? '5');
    if (query === '' || query.length > 253) {
      return failure(route, 422, 'VALIDATION_FAILED');
    }
    const includes = (text: string | null) => text?.toLowerCase().includes(query) ?? false;
    const group = <T>(items: T[]) => ({
      items: items.slice(0, limit),
      hasMore: items.length > limit,
    });
    return respond(route, {
      sites: group(
        visibleSites().flatMap((site) => {
          const matched = site.domains.filter(includes);
          return matched.length > 0 || includes(site.name) || includes(site.externalRef)
            ? [
                {
                  id: site.id,
                  name: site.name,
                  owner: site.owner,
                  externalRef: site.externalRef,
                  domainCount: site.domains.length,
                  matchedDomain: matched[0] ?? null,
                  matchedDomainCount: matched.length,
                },
              ]
            : [];
        }),
      ),
      upstreams: group(
        state.upstreams
          .filter((upstream) => [upstream.name, ...upstream.targets].some(includes))
          .map((upstream) => ({
            ...upstream,
            matchedTarget: upstream.targets.find(includes) ?? null,
          })),
      ),
      users: isAdmin ? group(state.users.filter((item) => includes(item.name))) : null,
    });
  }
  if (path === '/upstreams' && method === 'POST') {
    const input = body() as { name: string; targets: string[] };
    const upstream = { id: state.upstreams.length + 1, name: input.name, targets: input.targets };
    state.upstreams.push(upstream);
    return respond(route, upstream, 201);
  }
  if (path === '/api-keys' && method === 'GET') {
    return respond(
      route,
      state.apiKeys.filter((key) => key.userId === user.id),
    );
  }
  if (path === '/api-keys' && method === 'POST') {
    const input = body() as { name: string; expiresAt?: string };
    return respond(route, createApiKey(state, user.id, input), 201);
  }
  if ((match = /^\/api-keys\/(\d+)$/.exec(path)) && method === 'DELETE') {
    const keyId = match[1];
    state.apiKeys = state.apiKeys.filter((key) => String(key.id) !== keyId);
    return respond(route, null, 204);
  }
  if (
    (path.startsWith('/users') || path.startsWith('/audit-logs') || path.startsWith('/system')) &&
    !isAdmin
  ) {
    return failure(route, 403, 'FORBIDDEN');
  }
  if (path === '/users' && method === 'GET') {
    return respond(route, state.users);
  }
  if (path === '/users' && method === 'POST') {
    const input = body() as { name: string; role: 'ADMIN' | 'USER' };
    if (state.users.some((item) => item.name === input.name)) {
      return failure(route, 409, 'CONFLICT');
    }
    const created = {
      id: Math.max(...state.users.map((item) => item.id)) + 1,
      ...input,
      enabled: true,
      createdAt: NOW,
    };
    state.users.push(created);
    return respond(route, created, 201);
  }
  if ((match = /^\/users\/(\d+)$/.exec(path))) {
    const userId = match[1];
    const target = state.users.find((item) => String(item.id) === userId);
    if (!target) {
      return failure(route, 404, 'NOT_FOUND');
    }
    if (method === 'GET') {
      return respond(route, target);
    }
    if (method === 'PUT') {
      const input = body() as { role: 'ADMIN' | 'USER'; enabled: boolean };
      if (target.id === 1 && (input.role !== 'ADMIN' || !input.enabled)) {
        return failure(route, 409, 'CONFLICT');
      }
      Object.assign(target, input);
      return respond(route, target);
    }
    if (method === 'DELETE') {
      if (target.id === 1 || state.sites.some((site) => site.owner === target.name)) {
        return failure(route, 409, 'CONFLICT');
      }
      state.users = state.users.filter((item) => item !== target);
      return respond(route, null, 204);
    }
  }
  if ((match = /^\/users\/(\d+)\/api-keys$/.exec(path))) {
    const userId = Number(match[1]);
    if (method === 'GET') {
      return respond(
        route,
        state.apiKeys.filter((key) => key.userId === userId),
      );
    }
    return respond(
      route,
      createApiKey(state, userId, body() as { name: string; expiresAt?: string }),
      201,
    );
  }
  if (path === '/audit-logs' && method === 'GET') {
    const url = new URL(request.url());
    const limit = Number(url.searchParams.get('limit') ?? '100');
    const before = Number(url.searchParams.get('before') ?? String(Number.MAX_SAFE_INTEGER));
    return respond(route, state.auditLogs.filter((log) => log.id < before).slice(0, limit));
  }
  if (path === '/sites' && method === 'GET') {
    return respond(
      route,
      visibleSites().map((site) => toSiteResponse(state, site)),
    );
  }
  if (path === '/sites' && method === 'POST') {
    const input = body() as unknown as MockSiteInput;
    const taken = input.domains.filter((domain) =>
      state.sites.some((site) => site.domains.includes(domain)),
    );
    if (taken.length > 0) {
      return failure(route, 409, 'DOMAIN_CONFLICT', { domains: taken });
    }
    const matched = matchRules(state, [], input.rules);
    if ('unknownRuleId' in matched || (usesLegacyFields(input) && usesInitialPlugins(input))) {
      return failure(route, 422, 'VALIDATION_FAILED');
    }
    const site: MockSite = {
      id: Math.max(...state.sites.map((item) => item.id)) + 1,
      name: input.name,
      domains: input.domains,
      forceHttps: input.forceHttps ?? true,
      rules: matched.rules,
      owner: input.owner ?? user.name,
      externalRef: input.externalRef ?? null,
      currentRelease: null,
      createdAt: NOW,
      updatedAt: NOW,
    };
    state.sites.push(site);
    state.certificates.set(site.id, []);
    if (usesInitialPlugins(input)) {
      saveInitialPlugins(state, { level: 'SITE', siteId: site.id }, input.initialPlugins);
      site.rules.forEach((rule, index) => {
        saveInitialPlugins(
          state,
          { level: 'RULE', siteId: site.id, rule },
          input.rules[index]?.initialPlugins,
        );
      });
    } else {
      saveLegacyFields(state, site, input);
    }
    return respond(route, toSiteResponse(state, site), 201);
  }
  if ((match = /^\/sites\/(\d+)$/.exec(path))) {
    const site = findSite(match[1]);
    if (!site) {
      return failure(route, 404, 'SITE_NOT_FOUND');
    }
    if (method === 'GET') {
      return respond(route, toSiteResponse(state, site));
    }
    if (method === 'PUT') {
      const input = body() as unknown as MockSiteInput;
      const isPreserving = input.preservePlugins === true;
      if (
        (usesLegacyFields(input) && (isPreserving || usesInitialPlugins(input))) ||
        (usesInitialPlugins(input) && !isPreserving)
      ) {
        return failure(route, 422, 'VALIDATION_FAILED');
      }
      const matched = matchRules(state, site.rules, input.rules);
      if ('unknownRuleId' in matched) {
        return failure(route, 422, 'VALIDATION_FAILED', { ruleId: matched.unknownRuleId });
      }
      const previous = site.rules;
      const isNew = (rule: MockRule) => !previous.some((item) => item.ruleId === rule.ruleId);
      const matchedWithPlugins = matched.rules.find(
        (rule, index) =>
          !isNew(rule) && Object.keys(input.rules[index]?.initialPlugins ?? {}).length > 0,
      );
      if (matchedWithPlugins) {
        return failure(route, 422, 'VALIDATION_FAILED', { ruleId: matchedWithPlugins.ruleId });
      }
      const removed = previous.filter(
        (rule) => !matched.rules.some((item) => item.ruleId === rule.ruleId),
      );
      const lost = removed.filter((rule) => state.plugins.hasRuleSettings(rule.ruleId));
      const unspecified = matched.rules.filter(
        (rule, index) => isNew(rule) && input.rules[index]?.initialPlugins === undefined,
      );
      if (isPreserving && lost.length > 0 && unspecified.length > 0) {
        return failure(route, 409, 'CONFLICT', {
          removedRuleIds: lost.map((rule) => rule.ruleId),
          newPaths: unspecified.map((rule) => rule.path),
        });
      }
      const blocked = matched.rules.find(
        (rule) =>
          isPreserving &&
          rule.type === 'STATIC' &&
          state.plugins.find({ level: 'RULE', siteId: site.id, rule }, 'key-auth') !== undefined,
      );
      if (blocked) {
        return failure(route, 409, 'CONFLICT', { ruleId: blocked.ruleId, plugin: 'key-auth' });
      }
      removed.forEach((rule) => {
        state.plugins.removeRule(rule.ruleId);
      });
      Object.assign(site, {
        name: input.name,
        domains: input.domains,
        forceHttps: input.forceHttps ?? true,
        owner: input.owner ?? site.owner,
        externalRef: input.externalRef ?? site.externalRef,
        rules: matched.rules,
        updatedAt: NOW,
      });
      if (isPreserving) {
        matched.rules.forEach((rule, index) => {
          if (isNew(rule)) {
            saveInitialPlugins(
              state,
              { level: 'RULE', siteId: site.id, rule },
              input.rules[index]?.initialPlugins,
            );
          }
        });
      } else {
        saveLegacyFields(state, site, input);
      }
      return respond(route, toSiteResponse(state, site));
    }
    if (method === 'DELETE') {
      state.sites = state.sites.filter((item) => item.id !== site.id);
      return respond(route, null, 204);
    }
  }
  if (path === '/plugins' && method === 'GET') {
    return respond(
      route,
      PLUGIN_CATALOG.map((definition) => ({
        ...definition,
        scopes: definition.scopes.filter((scope) => isAdmin || scope !== 'GLOBAL'),
      })),
    );
  }
  if (
    (match =
      /^\/(?:global|sites\/(\d+)(?:\/rules\/(\d+))?)\/plugins(?:\/([a-z-]+)(\/preview)?)?$/.exec(
        path,
      ))
  ) {
    return handlePlugins(route, state, isAdmin, visibleSites(), match);
  }
  if ((match = /^\/sites\/(\d+)\/domains$/.exec(path)) && method === 'POST') {
    const site = findSite(match[1]);
    if (!site) {
      return failure(route, 404, 'SITE_NOT_FOUND');
    }
    const results = (body().domains as string[]).map((input) => {
      const domain = input.trim().toLowerCase();
      if (!isValidDomain(domain)) {
        return { input, domain: null, status: 'invalid', message: '域名格式不正确' };
      }
      if (site.domains.includes(domain)) {
        return { input, domain, status: 'exists', message: '域名已在本站点' };
      }
      if (state.sites.some((other) => other.domains.includes(domain))) {
        return { input, domain, status: 'conflict', message: '域名已被其他站点占用' };
      }
      site.domains.push(domain);
      state.certificates
        .get(site.id)
        ?.push({ domain, state: 'PENDING', expiresAt: null, nextAttemptAt: null, lastError: null });
      return { input, domain, status: 'added', message: null };
    });
    return respond(route, results);
  }
  if ((match = /^\/sites\/(\d+)\/domains\/([^/]+)$/.exec(path)) && method === 'DELETE') {
    const site = findSite(match[1]);
    const domain = decodeURIComponent(match[2] ?? '');
    if (site) {
      site.domains = site.domains.filter((item) => item !== domain);
    }
    return respond(route, null, 204);
  }
  if ((match = /^\/sites\/(\d+)\/certificates$/.exec(path)) && method === 'GET') {
    const site = findSite(match[1]);
    return site
      ? respond(
          route,
          (state.certificates.get(site.id) ?? []).filter((item) =>
            site.domains.includes(item.domain),
          ),
        )
      : failure(route, 404, 'SITE_NOT_FOUND');
  }
  if ((match = /^\/sites\/(\d+)\/certificates\/([^/]+)\/retry$/.exec(path)) && method === 'POST') {
    const certificate = state.certificates
      .get(Number(match[1]))
      ?.find((item) => item.domain === decodeURIComponent(match![2] ?? ''));
    return certificate
      ? respond(route, { ...certificate, nextAttemptAt: NOW })
      : failure(route, 404, 'DOMAIN_NOT_FOUND');
  }
  if ((match = /^\/sites\/(\d+)\/releases$/.exec(path))) {
    const site = findSite(match[1]);
    if (!site) {
      return failure(route, 404, 'SITE_NOT_FOUND');
    }
    const releases = state.releases.get(site.id) ?? [];
    if (method === 'GET') {
      return respond(route, releases);
    }
    if (method === 'POST') {
      if (!site.rules.some((rule) => rule.type === 'STATIC')) {
        return failure(route, 409, 'STATIC_RULE_REQUIRED');
      }
      const buffer = request.postDataBuffer() ?? Buffer.alloc(0);
      const sha256 = buffer.length.toString(16).padStart(64, 'a');
      const current = releases.find((release) => release.current);
      if (current?.sha256 === sha256) {
        return respond(route, current, 200);
      }
      const release: MockRelease = {
        number: Math.max(0, ...releases.map((item) => item.number)) + 1,
        size: buffer.length * 3,
        fileCount: 12,
        sha256,
        current: true,
        createdAt: NOW,
      };
      releases.forEach((item) => {
        item.current = false;
      });
      releases.unshift(release);
      state.releases.set(site.id, releases);
      site.currentRelease = release.number;
      return respond(route, release, 201);
    }
  }
  if ((match = /^\/sites\/(\d+)\/releases\/(\d+)\/activate$/.exec(path)) && method === 'POST') {
    const site = findSite(match[1]);
    const releases = site ? (state.releases.get(site.id) ?? []) : [];
    const target = releases.find((release) => String(release.number) === match![2]);
    if (!site || !target) {
      return failure(route, 404, 'RELEASE_NOT_FOUND');
    }
    releases.forEach((release) => {
      release.current = release === target;
    });
    site.currentRelease = target.number;
    return respond(route, target);
  }
  if ((match = /^\/sites\/(\d+)\/keys$/.exec(path))) {
    const siteId = Number(match[1]);
    const keys = state.keys.get(siteId) ?? [];
    if (method === 'GET') {
      return respond(route, keys);
    }
    const name = body().name as string;
    const key = { id: keys.length + 10, name, prefix: 'gsk_e2eN', createdAt: NOW };
    state.keys.set(siteId, [...keys, key]);
    return respond(route, { id: key.id, name, key: 'gsk_e2eNewAccessKey0123456789' }, 201);
  }
  return failure(route, 404, 'NOT_FOUND');
}

/** 三层的插件设置。match 依次是站点编号、规则编号、插件名、是否预览 */
function handlePlugins(
  route: Route,
  state: MockGatewayState,
  isAdmin: boolean,
  visibleSites: MockSite[],
  [, siteId, ruleId, name, preview]: RegExpExecArray,
) {
  const method = route.request().method();
  const site = visibleSites.find((item) => String(item.id) === siteId);
  const rule = site?.rules.find((item) => String(item.ruleId) === ruleId);
  if (siteId === undefined && !isAdmin) {
    return failure(route, 403, 'FORBIDDEN');
  }
  if (siteId !== undefined && !site) {
    return failure(route, 404, 'SITE_NOT_FOUND');
  }
  if (ruleId !== undefined && !rule) {
    return failure(route, 404, 'NOT_FOUND');
  }
  const target: MockTarget = !site
    ? { level: 'GLOBAL' }
    : rule
      ? { level: 'RULE', siteId: site.id, rule }
      : { level: 'SITE', siteId: site.id };
  if (name === undefined) {
    return respond(route, state.plugins.list(target));
  }
  if (name === 'effective' && site && rule) {
    return respond(route, state.plugins.effective(site, rule, isAdmin));
  }
  if (method === 'DELETE') {
    state.plugins.save(target, name, { mode: 'INHERIT' });
    return respond(route, null, 204);
  }
  const request = route.request().postDataJSON() as MockPluginRequest;
  if (!MockPlugins.isValid(target, name, request)) {
    return failure(route, 422, 'VALIDATION_FAILED', { plugin: name });
  }
  if (preview !== undefined) {
    return respond(route, state.plugins.preview(state.sites, target, name, request, isAdmin));
  }
  if (request.mode === 'INHERIT') {
    return failure(route, 422, 'VALIDATION_FAILED', { plugin: name, field: 'mode' });
  }
  state.plugins.save(target, name, request);
  return respond(
    route,
    state.plugins.list(target).find((setting) => setting.name === name),
  );
}

function createApiKey(
  state: MockGatewayState,
  userId: number,
  input: { name: string; expiresAt?: string },
) {
  const key: MockApiKey = {
    id: Math.max(...state.apiKeys.map((item) => item.id)) + 1,
    userId,
    name: input.name,
    prefix: NEW_API_KEY.slice(0, 10),
    createdAt: NOW,
    expiresAt: input.expiresAt ?? null,
    lastUsedAt: null,
  };
  state.apiKeys.push(key);
  return { id: key.id, name: key.name, key: NEW_API_KEY, expiresAt: key.expiresAt };
}

/** 用假网关代替管理 API。每个页面一份独立的数据 */
export async function mockGateway(page: Page): Promise<MockGatewayState> {
  const state = createState();
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const authorization = request.headers().authorization ?? null;
    state.requests.push({ method: request.method(), url: request.url(), authorization });
    const user = KEYS[(authorization ?? '').replace(/^Bearer /, '')];
    if (!user || state.isKeyRevoked) {
      return failure(route, 401, 'UNAUTHORIZED');
    }
    return handle(route, state, user);
  });
  return state;
}

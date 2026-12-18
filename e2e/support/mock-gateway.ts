import type { Page, Route } from '@playwright/test';

export interface MockUser {
  id: number;
  name: string;
  role: 'ADMIN' | 'USER';
}

export const ADMIN = { id: 1, name: 'admin', role: 'ADMIN' } satisfies MockUser;
export const ALICE = { id: 2, name: 'alice', role: 'USER' } satisfies MockUser;

/** 模拟网关接受的密钥 */
export const KEYS: Record<string, MockUser> = {
  gwk_admin_e2e_key: ADMIN,
  gwk_alice_e2e_key: ALICE,
};

interface MockGatewayState {
  /** 为 true 时任何请求都返回 401,用来模拟密钥失效 */
  isKeyRevoked: boolean;
  /** 收到的请求,用来检查有没有发请求、密钥有没有出现在地址里 */
  requests: { method: string; url: string; authorization: string | null }[];
}

function success(route: Route, data: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    headers: { 'X-Trace-Id': 'e2e-trace' },
    body: JSON.stringify({ code: status, message: '成功', data, traceId: 'e2e-trace' }),
  });
}

function failure(route: Route, status: number, errorCode: string) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify({
      code: status,
      message: '出错了',
      data: null,
      traceId: 'e2e-trace',
      errorCode,
    }),
  });
}

/** 用模拟数据代替网关的管理 API */
export async function mockGateway(page: Page): Promise<MockGatewayState> {
  const state: MockGatewayState = { isKeyRevoked: false, requests: [] };
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const authorization = request.headers().authorization ?? null;
    state.requests.push({ method: request.method(), url: request.url(), authorization });
    const user = KEYS[(authorization ?? '').replace(/^Bearer /, '')];
    if (!user || state.isKeyRevoked) {
      return failure(route, 401, 'UNAUTHORIZED');
    }
    const { pathname } = new URL(request.url());
    switch (pathname) {
      case '/api/v1/me':
        return success(route, user);
      case '/api/v1/system/status':
        return user.role === 'ADMIN'
          ? success(route, {
              kongReachable: true,
              inSync: true,
              acme: { enabled: true, directory: 'acme://letsencrypt.org' },
              adminDomain: null,
            })
          : failure(route, 403, 'FORBIDDEN');
      default:
        return failure(route, 404, 'NOT_FOUND');
    }
  });
  return state;
}

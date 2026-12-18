import { delay, http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { apiFailure, apiSuccess } from '@/test/api-mocks';
import { server } from '@/test/msw-server';

import { ApiError } from './api-error';
import { apiRequest, configureHttpClient, sendApiRequest } from './http-client';

function useSessionKey(apiKey: string | null, onUnauthorized = vi.fn()) {
  configureHttpClient({ getApiKey: () => apiKey, onUnauthorized });
  return onUnauthorized;
}

async function captureError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof ApiError) {
      return error;
    }
    throw error;
  }
  throw new Error('请求没有失败');
}

afterEach(() => {
  configureHttpClient({ getApiKey: () => null, onUnauthorized: () => undefined });
});

describe('apiRequest', () => {
  it('取出 data,密钥只放在 Authorization 请求头里', async () => {
    useSessionKey('gwk_session');
    let authorization: string | null = null;
    let url = '';
    server.use(
      http.get('*/api/v1/upstreams', ({ request }) => {
        authorization = request.headers.get('Authorization');
        url = request.url;
        return apiSuccess([{ id: 1, name: 'order-api', targets: ['backend:8080'] }]);
      }),
    );

    const data = await apiRequest('/upstreams', { query: { limit: 10, before: undefined } });

    expect(data).toEqual([{ id: 1, name: 'order-api', targets: ['backend:8080'] }]);
    expect(authorization).toBe('Bearer gwk_session');
    expect(url).toMatch(/\/api\/v1\/upstreams\?limit=10$/);
    expect(url).not.toContain('gwk_session');
  });

  it('返回状态码,用来区分 200 和 201', async () => {
    server.use(http.post('*/api/v1/sites/1/releases', () => apiSuccess({ number: 8 }, 201)));
    await expect(sendApiRequest('/sites/1/releases', { method: 'POST' })).resolves.toEqual({
      data: { number: 8 },
      status: 201,
    });
  });

  it('204 没有响应体', async () => {
    server.use(http.delete('*/api/v1/upstreams/1', () => new HttpResponse(null, { status: 204 })));
    await expect(apiRequest('/upstreams/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('按 JSON 提交请求体', async () => {
    let body: unknown;
    server.use(
      http.post('*/api/v1/upstreams', async ({ request }) => {
        body = await request.json();
        return apiSuccess({ id: 2 }, 201);
      }),
    );
    await apiRequest('/upstreams', {
      method: 'POST',
      body: { name: 'billing', targets: ['b:9000'] },
    });
    expect(body).toEqual({ name: 'billing', targets: ['b:9000'] });
  });

  it('出错时带上状态码、errorCode、message、details 和 traceId', async () => {
    server.use(
      http.post('*/api/v1/sites', () =>
        apiFailure(409, 'DOMAIN_CONFLICT', {
          message: '域名已被占用',
          details: { domains: ['taken.example.com'] },
          traceId: '4bac66ceb4fc4ad8919d96eb2930409b',
        }),
      ),
    );

    const error = await captureError(apiRequest('/sites', { method: 'POST', body: {} }));

    expect(error).toMatchObject({
      kind: 'http',
      status: 409,
      errorCode: 'DOMAIN_CONFLICT',
      serverMessage: '域名已被占用',
      details: { domains: ['taken.example.com'] },
      traceId: '4bac66ceb4fc4ad8919d96eb2930409b',
      isGatewayEnvelope: true,
    });
  });

  it('Kong 直接拒绝的请求不是 JSON,也能得到统一的错误', async () => {
    server.use(
      http.get('*/api/v1/me', () =>
        HttpResponse.html('<html><body>403 Forbidden</body></html>', {
          status: 403,
          headers: { 'X-Trace-Id': 'kong-request-id' },
        }),
      ),
    );

    const error = await captureError(apiRequest('/me'));

    expect(error).toMatchObject({
      kind: 'http',
      status: 403,
      errorCode: undefined,
      traceId: 'kong-request-id',
      isGatewayEnvelope: false,
    });
  });

  it('网关错误(502)返回纯文本', async () => {
    server.use(http.get('*/api/v1/me', () => HttpResponse.text('Bad Gateway', { status: 502 })));
    const error = await captureError(apiRequest('/me'));
    expect(error).toMatchObject({ kind: 'http', status: 502, isGatewayEnvelope: false });
  });

  it('网络不通', async () => {
    server.use(http.get('*/api/v1/me', () => HttpResponse.error()));
    const error = await captureError(apiRequest('/me'));
    expect(error.kind).toBe('network');
  });

  it('成功的响应不是约定的格式', async () => {
    server.use(http.get('*/api/v1/me', () => HttpResponse.text('<html></html>')));
    const error = await captureError(apiRequest('/me'));
    expect(error.kind).toBe('invalid-response');
  });

  it('用会话的密钥请求返回 401 时通知会话失效', async () => {
    const onUnauthorized = useSessionKey('gwk_expired');
    server.use(http.get('*/api/v1/sites', () => apiFailure(401, 'UNAUTHORIZED')));

    await captureError(apiRequest('/sites'));

    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('登录时验证的密钥返回 401,不当作会话失效', async () => {
    const onUnauthorized = useSessionKey(null);
    let authorization: string | null = null;
    server.use(
      http.get('*/api/v1/me', ({ request }) => {
        authorization = request.headers.get('Authorization');
        return apiFailure(401, 'UNAUTHORIZED');
      }),
    );

    const error = await captureError(apiRequest('/me', { apiKey: 'gwk_candidate' }));

    expect(error.status).toBe(401);
    expect(authorization).toBe('Bearer gwk_candidate');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('可以取消', async () => {
    server.use(
      http.get('*/api/v1/sites', async () => {
        await delay('infinite');
        return apiSuccess([]);
      }),
    );
    const controller = new AbortController();
    const request = apiRequest('/sites', { signal: controller.signal });
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
  });
});

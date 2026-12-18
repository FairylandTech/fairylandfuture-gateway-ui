import { http, HttpResponse, type JsonBodyType } from 'msw';

/** 与 manager 相同的返回格式 */
export function apiSuccess(data: JsonBodyType, status = 200) {
  return HttpResponse.json(
    { code: status, message: '成功', data, traceId: 'trace-ok' },
    { status, headers: { 'X-Trace-Id': 'trace-ok' } },
  );
}

export function apiFailure(
  status: number,
  errorCode: string,
  options: { message?: string; details?: Record<string, JsonBodyType>; traceId?: string } = {},
) {
  const traceId = options.traceId ?? 'trace-error';
  return HttpResponse.json(
    {
      code: status,
      message: options.message ?? '出错了',
      data: null,
      traceId,
      errorCode,
      ...(options.details ? { details: options.details } : {}),
    },
    { status, headers: { 'X-Trace-Id': traceId } },
  );
}

export const ADMIN_USER = { id: 1, name: 'admin', role: 'ADMIN' } as const;
export const REGULAR_USER = { id: 2, name: 'alice', role: 'USER' } as const;

/** GET /api/v1/me:只接受这里列出的密钥 */
export function meHandler(keys: Record<string, { id: number; name: string; role: string }>) {
  return http.get('*/api/v1/me', ({ request }) => {
    const authorization = request.headers.get('Authorization') ?? '';
    const user = keys[authorization.replace(/^Bearer /, '')];
    return user ? apiSuccess(user) : apiFailure(401, 'UNAUTHORIZED');
  });
}

export const systemStatusHandler = http.get('*/api/v1/system/status', () =>
  apiSuccess({
    kongReachable: true,
    inSync: true,
    acme: { enabled: true, directory: 'acme://letsencrypt.org' },
    adminDomain: null,
  }),
);

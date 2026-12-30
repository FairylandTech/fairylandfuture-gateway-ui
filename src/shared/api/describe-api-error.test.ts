import { describe, expect, it } from 'vitest';

import errorsEn from '@/shared/i18n/locales/en/errors.json';
import errorsZh from '@/shared/i18n/locales/zh-CN/errors.json';

import gatewayApi from '../../../openapi/gateway-api.json';
import { ApiError } from './api-error';
import { describeApiError, KNOWN_ERROR_CODES } from './describe-api-error';

function gatewayError(status: number, errorCode: string, details?: Record<string, unknown>) {
  return new ApiError({
    kind: 'http',
    status,
    errorCode,
    serverMessage: '后端的说明',
    details,
    traceId: 'trace-1',
    isGatewayEnvelope: true,
  });
}

describe('错误码的翻译', () => {
  it('OpenAPI 文档列出的每个错误码都在前端登记了', () => {
    const documented = gatewayApi.components.schemas.ResponseMeResponse.properties.errorCode.enum;
    expect([...KNOWN_ERROR_CODES].sort()).toEqual([...documented].sort());
  });

  it.each(KNOWN_ERROR_CODES)('%s 在两种语言里都有说明', (code) => {
    expect(errorsEn.codes).toHaveProperty(code);
    expect(errorsZh.codes).toHaveProperty(code);
  });
});

describe('describeApiError', () => {
  it('按 errorCode 取说明,把冲突的域名放进说明里', () => {
    const description = describeApiError(
      gatewayError(409, 'DOMAIN_CONFLICT', { domains: ['a.example.com', 'b.example.com'] }),
    );
    expect(description.messageKey).toBe('codes.DOMAIN_CONFLICT');
    expect(description.values.domains).toBe('a.example.com, b.example.com');
    expect(description.shouldShowTraceId).toBe(false);
    expect(description.serverMessage).toBeUndefined();
  });

  it('RETRY_COOLDOWN 用 retryAt 说明什么时候可以重试', () => {
    const description = describeApiError(
      gatewayError(409, 'RETRY_COOLDOWN', { retryAt: '2026-12-17T04:22:10Z' }),
    );
    expect(description.dateTimeValues.retryAt).toBe('2026-12-17T04:22:10Z');
  });

  it('CHANGE_QUEUE_TIMEOUT 说明等待的上限,响应里没有时用固定的值', () => {
    expect(
      describeApiError(gatewayError(503, 'CHANGE_QUEUE_TIMEOUT', { maxWaitSeconds: 45 })).values,
    ).toEqual({ maxWaitSeconds: 45 });
    expect(describeApiError(gatewayError(503, 'CHANGE_QUEUE_TIMEOUT')).values).toEqual({
      maxWaitSeconds: 30,
    });
  });

  it('PACKAGE_TOO_LARGE 按超出的上限说明', () => {
    expect(
      describeApiError(gatewayError(413, 'PACKAGE_TOO_LARGE', { maxUploadBytes: 1024 })),
    ).toMatchObject({
      messageKey: 'packageLimits.maxUploadBytes',
      byteValues: { limit: 1024 },
    });
    expect(
      describeApiError(gatewayError(422, 'PACKAGE_TOO_LARGE', { maxFiles: 20000 })),
    ).toMatchObject({
      messageKey: 'packageLimits.maxFiles',
      values: { limit: 20000 },
    });
  });

  it('VALIDATION_FAILED 的具体原因只在后端的 message 里,附上原文', () => {
    expect(describeApiError(gatewayError(422, 'VALIDATION_FAILED')).serverMessage).toBe(
      '后端的说明',
    );
  });

  it('不认识的 errorCode 显示通用说明、后端原文和 traceId', () => {
    const description = describeApiError(gatewayError(409, 'SOMETHING_NEW'));
    expect(description).toMatchObject({
      messageKey: 'generic',
      serverMessage: '后端的说明',
      traceId: 'trace-1',
      shouldShowTraceId: true,
    });
  });

  it('500 显示 traceId', () => {
    expect(describeApiError(gatewayError(500, 'INTERNAL_ERROR')).shouldShowTraceId).toBe(true);
  });

  it('Kong 直接拒绝和网关错误', () => {
    const forbidden = new ApiError({ kind: 'http', status: 403 });
    const httpsRequired = new ApiError({ kind: 'http', status: 426 });
    const badGateway = new ApiError({ kind: 'http', status: 502, traceId: 'kong-id' });
    expect(describeApiError(forbidden).messageKey).toBe('proxy.forbidden');
    expect(describeApiError(httpsRequired).messageKey).toBe('proxy.httpsRequired');
    expect(describeApiError(badGateway)).toMatchObject({
      messageKey: 'proxy.unavailable',
      shouldShowTraceId: true,
      traceId: 'kong-id',
    });
  });

  it('网络不通', () => {
    expect(describeApiError(new ApiError({ kind: 'network' })).messageKey).toBe('network');
  });
});

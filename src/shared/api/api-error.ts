/**
 * 请求失败的原因:
 * - http:收到了响应,状态码不是 2xx。manager 返回的有 errorCode;Kong 直接拒绝的(403、426)和网关错误(502、503、504)没有
 * - network:网络不通,没有收到响应
 * - invalid-response:成功的响应不是约定的格式
 */
export type ApiErrorKind = 'http' | 'network' | 'invalid-response';

export interface ApiErrorInit {
  kind: ApiErrorKind;
  status?: number;
  errorCode?: string;
  serverMessage?: string;
  details?: Record<string, unknown>;
  traceId?: string;
  /** 响应体是 manager 的统一格式 */
  isGatewayEnvelope?: boolean;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  readonly errorCode: string | undefined;
  /** 后端的 message,只有中文。只在没有对应翻译时附在通用说明后面 */
  readonly serverMessage: string | undefined;
  readonly details: Record<string, unknown> | undefined;
  readonly traceId: string | undefined;
  readonly isGatewayEnvelope: boolean;

  constructor(init: ApiErrorInit) {
    // message 只用于调试,不包含请求头和密钥
    super([init.kind, init.status, init.errorCode].filter((part) => part !== undefined).join(' '));
    this.name = 'ApiError';
    this.kind = init.kind;
    this.status = init.status;
    this.errorCode = init.errorCode;
    this.serverMessage = init.serverMessage;
    this.details = init.details;
    this.traceId = init.traceId;
    this.isGatewayEnvelope = init.isGatewayEnvelope ?? false;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function hasErrorCode(error: unknown, errorCode: string): error is ApiError {
  return isApiError(error) && error.errorCode === errorCode;
}

/** 4xx 是请求本身的问题,重试也不会成功 */
export function isClientError(error: unknown): boolean {
  return (
    isApiError(error) && error.status !== undefined && error.status >= 400 && error.status < 500
  );
}

/** 请求被取消。不同环境的 DOMException 不是同一个类,按名称判断 */
export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

/** details 里的一个值,只取文字和数字 */
export function readDetailText(error: ApiError, name: string): string | undefined {
  const value = error.details?.[name];
  return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
}

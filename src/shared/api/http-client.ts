import { API_BASE_PATH } from '@/shared/config/app-constants';

import { ApiError, isAbortError } from './api-error';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: HttpMethod;
  query?: Record<string, QueryValue>;
  /** 按 JSON 提交 */
  body?: unknown;
  signal?: AbortSignal;
  /**
   * 使用这个密钥,而不是会话里保存的。只用于登录时验证还没有保存的密钥:
   * 这时返回 401 说明密钥不对,不能当作登录失效处理。
   */
  apiKey?: string;
}

export interface ApiResponse<T> {
  data: T;
  status: number;
}

export interface HttpClientConfig {
  /** 当前会话的密钥。没有登录时返回 null */
  getApiKey: () => string | null;
  /** 用会话的密钥请求时返回 401:密钥已失效 */
  onUnauthorized: () => void;
}

let clientConfig: HttpClientConfig = {
  getApiKey: () => null,
  onUnauthorized: () => undefined,
};

/** 由 app 在启动时接入会话。shared 不能依赖 features */
export function configureHttpClient(config: HttpClientConfig): void {
  clientConfig = config;
}

interface Envelope {
  code: number;
  message?: string;
  data?: unknown;
  traceId?: string;
  errorCode?: string;
  details?: Record<string, unknown>;
}

function isEnvelope(value: unknown): value is Envelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { code?: unknown }).code === 'number' &&
    'data' in value
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function buildApiUrl(path: string, query?: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(name, String(value));
    }
  }
  const queryString = search.toString();
  return `${API_BASE_PATH}${path}${queryString ? `?${queryString}` : ''}`;
}

function parseJson(text: string): unknown {
  if (text === '') {
    return undefined;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    // Kong 和网关错误可能返回 HTML 或纯文本
    return undefined;
  }
}

/**
 * 把响应转换成数据或统一的错误。fetch 和上传(XMLHttpRequest)共用。
 */
export function readResponse<T>(
  status: number,
  bodyText: string,
  traceIdHeader: string | null,
): ApiResponse<T> {
  const headerTraceId = traceIdHeader ?? undefined;
  if (status === 204) {
    return { data: undefined as T, status };
  }
  const payload = parseJson(bodyText);
  const envelope = isEnvelope(payload) ? payload : undefined;
  if (status >= 200 && status < 300) {
    if (!envelope) {
      throw new ApiError({ kind: 'invalid-response', status, traceId: headerTraceId });
    }
    return { data: envelope.data as T, status };
  }
  throw new ApiError({
    kind: 'http',
    status,
    errorCode: envelope?.errorCode,
    serverMessage: envelope?.message,
    details: isRecord(envelope?.details) ? envelope.details : undefined,
    traceId: envelope?.traceId ?? headerTraceId,
    isGatewayEnvelope: envelope !== undefined,
  });
}

function resolveApiKey(options: RequestOptions): { apiKey: string | null; isSessionKey: boolean } {
  if (options.apiKey !== undefined) {
    return { apiKey: options.apiKey, isSessionKey: false };
  }
  return { apiKey: clientConfig.getApiKey(), isSessionKey: true };
}

export function handleUnauthorized(error: unknown, isSessionKey: boolean): void {
  if (isSessionKey && error instanceof ApiError && error.kind === 'http' && error.status === 401) {
    clientConfig.onUnauthorized();
  }
}

/** 发送请求,返回数据和状态码。需要区分 200 和 201 时使用 */
export async function sendApiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const { apiKey, isSessionKey } = resolveApiKey(options);
  const headers = new Headers({ Accept: 'application/json' });
  if (apiKey) {
    // 密钥只出现在这个请求头里
    headers.set('Authorization', `Bearer ${apiKey}`);
  }
  let body: string | undefined;
  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    // 解析成完整的地址:同源请求,测试环境(Node 的 fetch)也能处理
    response = await fetch(new URL(buildApiUrl(path, options.query), window.location.origin), {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: options.signal,
      credentials: 'omit',
      cache: 'no-store',
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError({ kind: 'network' });
  }

  let bodyText: string;
  try {
    bodyText = response.status === 204 ? '' : await response.text();
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError({ kind: 'network', status: response.status });
  }

  try {
    return readResponse<T>(response.status, bodyText, response.headers.get('X-Trace-Id'));
  } catch (error) {
    handleUnauthorized(error, isSessionKey);
    throw error;
  }
}

/** 发送请求,返回 data */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { data } = await sendApiRequest<T>(path, options);
  return data;
}

export interface UploadOptions {
  method?: Extract<HttpMethod, 'POST' | 'PUT'>;
  contentType: string;
  signal?: AbortSignal;
  onProgress?: (loadedBytes: number, totalBytes: number) => void;
}

/**
 * 上传文件,请求体就是文件本身。fetch 拿不到上传进度,所以这里用 XMLHttpRequest。
 */
export function uploadApiFile<T>(
  path: string,
  file: Blob,
  options: UploadOptions,
): Promise<ApiResponse<T>> {
  const { apiKey, isSessionKey } = resolveApiKey({});
  return new Promise((resolve, reject) => {
    if (options.signal?.aborted) {
      reject(new DOMException('Upload aborted', 'AbortError'));
      return;
    }
    const request = new XMLHttpRequest();
    request.open(options.method ?? 'POST', buildApiUrl(path));
    request.setRequestHeader('Accept', 'application/json');
    request.setRequestHeader('Content-Type', options.contentType);
    if (apiKey) {
      request.setRequestHeader('Authorization', `Bearer ${apiKey}`);
    }
    request.upload.addEventListener('progress', (event) => {
      options.onProgress?.(event.loaded, event.lengthComputable ? event.total : file.size);
    });
    const handleAbort = () => request.abort();
    options.signal?.addEventListener('abort', handleAbort, { once: true });
    const cleanUp = () => options.signal?.removeEventListener('abort', handleAbort);

    request.addEventListener('load', () => {
      cleanUp();
      try {
        resolve(
          readResponse<T>(
            request.status,
            request.responseText,
            request.getResponseHeader('X-Trace-Id'),
          ),
        );
      } catch (error) {
        handleUnauthorized(error, isSessionKey);
        reject(error instanceof Error ? error : new ApiError({ kind: 'invalid-response' }));
      }
    });
    request.addEventListener('error', () => {
      cleanUp();
      reject(new ApiError({ kind: 'network' }));
    });
    request.addEventListener('abort', () => {
      cleanUp();
      reject(new DOMException('Upload aborted', 'AbortError'));
    });
    request.send(file);
  });
}

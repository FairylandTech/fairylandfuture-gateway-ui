import type { ApiSchemas } from './api-schemas';
import { isApiError } from './api-error';

/** OpenAPI 文档列出的全部错误码 */
export type ErrorCode = NonNullable<ApiSchemas['ResponseMeResponse']['errorCode']>;

export const KNOWN_ERROR_CODES: readonly ErrorCode[] = [
  'BAD_REQUEST',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'NOT_FOUND',
  'METHOD_NOT_ALLOWED',
  'UNSUPPORTED_MEDIA_TYPE',
  'CONFLICT',
  'VALIDATION_FAILED',
  'INTERNAL_ERROR',
  'SITE_NOT_FOUND',
  'UPSTREAM_NOT_FOUND',
  'DOMAIN_NOT_FOUND',
  'DOMAIN_INVALID',
  'DOMAIN_CONFLICT',
  'DOMAIN_LIMIT_EXCEEDED',
  'EXTERNAL_REF_CONFLICT',
  'RETRY_COOLDOWN',
  'NO_FAILED_CERTIFICATE',
  'STATIC_RULE_REQUIRED',
  'RELEASE_NOT_FOUND',
  'PACKAGE_TOO_LARGE',
  'PACKAGE_INVALID',
  'KONG_REJECTED',
  'KONG_UNAVAILABLE',
  'CHANGE_QUEUE_TIMEOUT',
];

/** 这些错误码的具体原因只在后端的 message 里,所以把原文附在说明后面 */
const CODES_WITH_SERVER_REASON: ReadonlySet<ErrorCode> = new Set([
  'BAD_REQUEST',
  'CONFLICT',
  'VALIDATION_FAILED',
]);

const PACKAGE_LIMITS = ['maxUploadBytes', 'maxExtractedBytes', 'maxFiles'] as const;
type PackageLimit = (typeof PACKAGE_LIMITS)[number];

/** 修改排队等待的上限。响应里没有时用后端固定的值 */
const DEFAULT_QUEUE_WAIT_SECONDS = 30;

/** 错误提示里最多列出的域名 */
const MAX_LISTED_DOMAINS = 10;

export type ErrorMessageKey =
  | 'generic'
  | 'network'
  | 'invalidResponse'
  | 'proxy.forbidden'
  | 'proxy.httpsRequired'
  | 'proxy.unavailable'
  | `codes.${ErrorCode}`
  | `packageLimits.${PackageLimit}`;

export interface ErrorDescription {
  /** errors 命名空间里的 key */
  messageKey: ErrorMessageKey;
  /** 原样插入的值 */
  values: Record<string, string | number>;
  /** 需要按时间格式化后插入的值(ISO 8601) */
  dateTimeValues: Record<string, string>;
  /** 需要按字节格式化后插入的值 */
  byteValues: Record<string, number>;
  /** 附在说明后面的后端原文 */
  serverMessage: string | undefined;
  traceId: string | undefined;
  /** 500 和不认识的错误要显示 trace id,方便查日志 */
  shouldShowTraceId: boolean;
}

export function isKnownErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && (KNOWN_ERROR_CODES as readonly string[]).includes(value);
}

function listDomains(value: unknown): string {
  if (!Array.isArray(value)) {
    return '';
  }
  const domains = value.filter((item): item is string => typeof item === 'string');
  const listed = domains.slice(0, MAX_LISTED_DOMAINS).join(', ');
  const rest = domains.length - MAX_LISTED_DOMAINS;
  return rest > 0 ? `${listed} (+${rest})` : listed;
}

function asText(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function emptyDescription(messageKey: ErrorMessageKey): ErrorDescription {
  return {
    messageKey,
    values: {},
    dateTimeValues: {},
    byteValues: {},
    serverMessage: undefined,
    traceId: undefined,
    shouldShowTraceId: false,
  };
}

function describeKnownCode(
  code: ErrorCode,
  details: Record<string, unknown>,
  description: ErrorDescription,
): ErrorDescription {
  switch (code) {
    case 'DOMAIN_CONFLICT':
    case 'DOMAIN_INVALID':
    case 'DOMAIN_NOT_FOUND':
      description.values.domains = listDomains(details.domains);
      break;
    case 'DOMAIN_LIMIT_EXCEEDED':
      description.values.limit = asNumber(details.limit) ?? '';
      description.values.count = asNumber(details.count) ?? '';
      break;
    case 'EXTERNAL_REF_CONFLICT':
      description.values.siteId = asText(details.siteId);
      description.values.externalRef = asText(details.externalRef);
      break;
    case 'UPSTREAM_NOT_FOUND':
      description.values.upstream = asText(details.upstream);
      break;
    case 'CHANGE_QUEUE_TIMEOUT':
      description.values.maxWaitSeconds =
        asNumber(details.maxWaitSeconds) ?? DEFAULT_QUEUE_WAIT_SECONDS;
      break;
    case 'RETRY_COOLDOWN':
      description.dateTimeValues.retryAt = asText(details.retryAt);
      break;
    case 'PACKAGE_TOO_LARGE': {
      const limit = PACKAGE_LIMITS.find((name) => asNumber(details[name]) !== undefined);
      if (limit) {
        description.messageKey = `packageLimits.${limit}`;
        const value = asNumber(details[limit]) ?? 0;
        if (limit === 'maxFiles') {
          description.values.limit = value;
        } else {
          description.byteValues.limit = value;
        }
      }
      break;
    }
    default:
      break;
  }
  return description;
}

/**
 * 把请求的错误转换成当前语言的说明。后端的 message 只有中文,所以按 errorCode 在前端翻译。
 */
export function describeApiError(error: unknown): ErrorDescription {
  if (!isApiError(error)) {
    return { ...emptyDescription('generic'), shouldShowTraceId: true };
  }
  const base: ErrorDescription = {
    ...emptyDescription('generic'),
    traceId: error.traceId,
  };

  if (error.kind === 'network') {
    return { ...base, messageKey: 'network' };
  }
  if (error.kind === 'invalid-response') {
    return { ...base, messageKey: 'invalidResponse', shouldShowTraceId: true };
  }

  if (!error.isGatewayEnvelope) {
    // Kong 直接拒绝的请求,或网关错误,响应不是 manager 的格式
    if (error.status === 403) {
      return { ...base, messageKey: 'proxy.forbidden' };
    }
    if (error.status === 426) {
      return { ...base, messageKey: 'proxy.httpsRequired' };
    }
    if (error.status !== undefined && error.status >= 500) {
      return { ...base, messageKey: 'proxy.unavailable', shouldShowTraceId: true };
    }
    return { ...base, shouldShowTraceId: true };
  }

  if (!isKnownErrorCode(error.errorCode)) {
    // 以后可能增加新的错误码:显示通用说明,附上后端的原文
    return { ...base, serverMessage: error.serverMessage, shouldShowTraceId: true };
  }

  const code = error.errorCode;
  const description = describeKnownCode(code, error.details ?? {}, {
    ...base,
    messageKey: `codes.${code}`,
    values: {},
    dateTimeValues: {},
    byteValues: {},
  });
  if (CODES_WITH_SERVER_REASON.has(code)) {
    description.serverMessage = error.serverMessage;
  }
  description.shouldShowTraceId = code === 'INTERNAL_ERROR';
  return description;
}

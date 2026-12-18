import type { RateLimit } from './site';

/** 与后端一致:以 / 开头,只能包含字母、数字和 . _ ~ - /,每段不能为空 */
const PATH_FORMAT = /^\/(?:[A-Za-z0-9._~-]+\/)*[A-Za-z0-9._~-]*$/;
const DOT_SEGMENT = /^(?:.*\/)?\.{1,2}(?:\/.*)?$/;
/** 保留给证书验证 */
const ACME_PATH = '/.well-known/acme-challenge';
const MAX_PATH_LENGTH = 200;

export const MIN_READ_TIMEOUT = 1;
export const MAX_READ_TIMEOUT = 3600;

export type RulePathProblem = 'required' | 'tooLong' | 'format' | 'dotSegment' | 'reserved';

export function validateRulePath(path: string): RulePathProblem | null {
  if (path === '') {
    return 'required';
  }
  if (path.length > MAX_PATH_LENGTH) {
    return 'tooLong';
  }
  if (!PATH_FORMAT.test(path)) {
    return 'format';
  }
  if (DOT_SEGMENT.test(path)) {
    return 'dotSegment';
  }
  if (path.startsWith(ACME_PATH)) {
    return 'reserved';
  }
  return null;
}

/** 路径不能重复。返回重复出现的路径 */
export function findDuplicatePaths(paths: readonly string[]): Set<string> {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const path of paths) {
    if (seen.has(path)) {
      duplicates.add(path);
    }
    seen.add(path);
  }
  return duplicates;
}

export type RateLimitProblem = 'empty' | 'notPositive' | 'order';

/** 至少设置一个;都要大于 0;较长时间的次数不能小于较短时间的 */
export function validateRateLimit(limit: RateLimit): RateLimitProblem | null {
  const values = [limit.second, limit.minute, limit.hour].filter(
    (value): value is number => value !== null,
  );
  if (values.length === 0) {
    return 'empty';
  }
  if (values.some((value) => !Number.isInteger(value) || value < 1)) {
    return 'notPositive';
  }
  for (let index = 1; index < values.length; index += 1) {
    if ((values[index] ?? 0) < (values[index - 1] ?? 0)) {
      return 'order';
    }
  }
  return null;
}

export function isValidReadTimeout(seconds: number): boolean {
  return Number.isInteger(seconds) && seconds >= MIN_READ_TIMEOUT && seconds <= MAX_READ_TIMEOUT;
}

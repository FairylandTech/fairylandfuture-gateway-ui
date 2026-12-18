/** 增加域名时一个域名的结果。部分成功是正常情况 */
export type DomainBindStatus = 'added' | 'exists' | 'conflict' | 'invalid';

export interface DomainBindResult {
  /** 请求里填写的内容 */
  input: string;
  /** 规范化后的域名,格式不正确时为 null */
  domain: string | null;
  status: DomainBindStatus;
}

export const DOMAIN_BIND_STATUSES: readonly DomainBindStatus[] = [
  'added',
  'exists',
  'conflict',
  'invalid',
];

export function countBindResults(
  results: readonly DomainBindResult[],
): Record<DomainBindStatus, number> {
  const counts: Record<DomainBindStatus, number> = { added: 0, exists: 0, conflict: 0, invalid: 0 };
  for (const result of results) {
    counts[result.status] += 1;
  }
  return counts;
}

/** 分批提交时的进度 */
export interface BatchProgress {
  completed: number;
  total: number;
}

/**
 * 修改站点前发现它没有域名。PUT 的 domains 不能为空,要先增加域名再修改设置。
 */
export class SiteHasNoDomainsError extends Error {
  constructor() {
    super('site has no domains');
    this.name = 'SiteHasNoDomainsError';
  }
}

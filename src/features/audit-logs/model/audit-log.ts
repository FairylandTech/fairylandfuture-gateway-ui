export interface AuditLog {
  /** 翻页时传给 before */
  id: number;
  createdAt: string;
  /** 操作人的用户名 */
  user: string;
  method: string;
  path: string;
  status: number;
  /** 后端生成的说明,原样显示;没有时为 null */
  detail: string | null;
  ip: string;
}

/** 每次加载的条数 */
export const AUDIT_LOG_PAGE_SIZE = 100;

export type StatusClass = '2xx' | '4xx' | '5xx';
export const STATUS_CLASSES: readonly StatusClass[] = ['2xx', '4xx', '5xx'];
export const METHODS = ['POST', 'PUT', 'DELETE'] as const;

export interface AuditLogFilters {
  user: string | null;
  method: string | null;
  status: StatusClass | null;
}

export function getStatusClass(status: number): StatusClass | null {
  if (status >= 200 && status < 300) {
    return '2xx';
  }
  if (status >= 400 && status < 500) {
    return '4xx';
  }
  if (status >= 500 && status < 600) {
    return '5xx';
  }
  return null;
}

const PLUGIN_PREVIEW_PATH = /\/plugins\/[^/]+\/preview$/;

/** 插件的变更预览。它是 POST,所以也有记录,但是没有修改任何内容 */
export function isPluginPreview(log: Pick<AuditLog, 'method' | 'path'>): boolean {
  return log.method === 'POST' && PLUGIN_PREVIEW_PATH.test(log.path);
}

/** 只筛选已经加载的内容。后端没有筛选参数 */
export function filterAuditLogs(logs: readonly AuditLog[], filters: AuditLogFilters): AuditLog[] {
  return logs.filter(
    (log) =>
      (filters.user === null || log.user === filters.user) &&
      (filters.method === null || log.method === filters.method) &&
      (filters.status === null || getStatusClass(log.status) === filters.status),
  );
}

export function isAuditLogFiltered(filters: AuditLogFilters): boolean {
  return filters.user !== null || filters.method !== null || filters.status !== null;
}

/** 下一页的 before:这一页不满时说明已经到底 */
export function getNextBefore(page: readonly AuditLog[], pageSize: number): number | undefined {
  const last = page[page.length - 1];
  return page.length < pageSize || !last ? undefined : last.id;
}

export function parseAuditLogFilters(params: URLSearchParams): AuditLogFilters {
  const status = params.get('status');
  return {
    user: params.get('user'),
    method: params.get('method'),
    status: STATUS_CLASSES.find((value) => value === status) ?? null,
  };
}

export function serializeAuditLogFilters(filters: AuditLogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.user !== null) {
    params.set('user', filters.user);
  }
  if (filters.method !== null) {
    params.set('method', filters.method);
  }
  if (filters.status !== null) {
    params.set('status', filters.status);
  }
  return params;
}

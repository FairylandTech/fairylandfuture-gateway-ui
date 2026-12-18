import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { AuditLog } from '../model/audit-log';

function toAuditLog(response: ApiSchemas['AuditLogResponse']): AuditLog {
  return {
    id: requireField(response.id, 'id'),
    createdAt: requireField(response.createdAt, 'createdAt'),
    user: response.user ?? '',
    method: requireField(response.method, 'method'),
    path: requireField(response.path, 'path'),
    status: requireField(response.status, 'status'),
    detail: response.detail ?? null,
    ip: response.ip ?? '',
  };
}

/** 操作日志,新的在前。用 limit 和 before 向前翻页,没有总数 */
export async function listAuditLogs(options: {
  limit: number;
  before?: number;
  signal?: AbortSignal;
}): Promise<AuditLog[]> {
  const response = await apiRequest<ApiSchemas['AuditLogResponse'][]>('/audit-logs', {
    query: { limit: options.limit, before: options.before },
    signal: options.signal,
  });
  return response.map(toAuditLog);
}

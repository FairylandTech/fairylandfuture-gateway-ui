import { describe, expect, it } from 'vitest';

import {
  filterAuditLogs,
  getNextBefore,
  getStatusClass,
  isPluginPreview,
  parseAuditLogFilters,
  serializeAuditLogFilters,
  type AuditLog,
} from './audit-log';

function log(id: number, user: string, method: string, status: number): AuditLog {
  return {
    id,
    createdAt: '2026-12-18T00:00:00Z',
    user,
    method,
    path: '/api/v1/sites',
    status,
    detail: null,
    ip: '203.0.113.5',
  };
}

const LOGS = [
  log(5, 'alice', 'POST', 200),
  log(4, 'admin', 'DELETE', 204),
  log(3, 'admin', 'PUT', 409),
  log(2, 'bob', 'POST', 502),
];

describe('audit logs', () => {
  it('按用户、方法、状态码筛选已经加载的内容', () => {
    expect(
      filterAuditLogs(LOGS, { user: 'admin', method: null, status: null }).map((item) => item.id),
    ).toEqual([4, 3]);
    expect(
      filterAuditLogs(LOGS, { user: null, method: 'POST', status: null }).map((item) => item.id),
    ).toEqual([5, 2]);
    expect(
      filterAuditLogs(LOGS, { user: null, method: null, status: '2xx' }).map((item) => item.id),
    ).toEqual([5, 4]);
    expect(
      filterAuditLogs(LOGS, { user: null, method: null, status: '5xx' }).map((item) => item.id),
    ).toEqual([2]);
  });

  it('状态码分类', () => {
    expect(getStatusClass(201)).toBe('2xx');
    expect(getStatusClass(409)).toBe('4xx');
    expect(getStatusClass(503)).toBe('5xx');
    expect(getStatusClass(302)).toBeNull();
  });

  it('认出插件的预览:它有记录,但没有修改内容', () => {
    const path = '/api/v1/sites/1/rules/2/plugins/cors';
    expect(isPluginPreview({ method: 'POST', path: `${path}/preview` })).toBe(true);
    expect(isPluginPreview({ method: 'POST', path: '/api/v1/global/plugins/cors/preview' })).toBe(
      true,
    );
    expect(isPluginPreview({ method: 'PUT', path })).toBe(false);
    expect(isPluginPreview({ method: 'POST', path: '/api/v1/sites' })).toBe(false);
  });

  it('这一页不满时没有下一页,否则用最后一条的编号', () => {
    expect(getNextBefore(LOGS, 4)).toBe(2);
    expect(getNextBefore(LOGS, 100)).toBeUndefined();
    expect(getNextBefore([], 100)).toBeUndefined();
  });

  it('筛选条件写在地址里', () => {
    const filters = { user: 'alice', method: 'POST', status: '4xx' as const };
    expect(parseAuditLogFilters(serializeAuditLogFilters(filters))).toEqual(filters);
    expect(parseAuditLogFilters(new URLSearchParams('status=3xx'))).toEqual({
      user: null,
      method: null,
      status: null,
    });
  });
});

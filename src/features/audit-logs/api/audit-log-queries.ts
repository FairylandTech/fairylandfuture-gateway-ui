import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { AUDIT_LOG_PAGE_SIZE, getNextBefore } from '../model/audit-log';
import { listAuditLogs } from './audit-log-api';

export const AUDIT_LOG_QUERY_KEYS = {
  all: ['audit-logs'] as const,
  list: ['audit-logs', 'list'] as const,
  recent: (limit: number) => ['audit-logs', 'recent', limit] as const,
};

/** 操作日志,向下加载更多 */
export function useAuditLogsInfiniteQuery() {
  return useInfiniteQuery({
    queryKey: AUDIT_LOG_QUERY_KEYS.list,
    queryFn: ({ pageParam, signal }) =>
      listAuditLogs({ limit: AUDIT_LOG_PAGE_SIZE, before: pageParam, signal }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => getNextBefore(lastPage, AUDIT_LOG_PAGE_SIZE),
  });
}

/** 最近的几条操作日志 */
export function useRecentAuditLogsQuery(limit: number) {
  return useQuery({
    queryKey: AUDIT_LOG_QUERY_KEYS.recent(limit),
    queryFn: ({ signal }) => listAuditLogs({ limit, signal }),
  });
}

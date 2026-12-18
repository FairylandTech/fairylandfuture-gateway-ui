import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export { AUDIT_LOG_QUERY_KEYS } from './api/audit-log-queries';
export { AuditLogsList } from './components/audit-logs-list';
export { RecentAuditLogs } from './components/recent-audit-logs';
export { type AuditLog } from './model/audit-log';

export const AUDIT_LOGS_LOCALES = { en, 'zh-CN': zhCN };

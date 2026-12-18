import 'i18next';

import type auditLogs from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'audit-logs': typeof auditLogs;
  }
}

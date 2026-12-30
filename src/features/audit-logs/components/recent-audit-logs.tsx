import { RightOutlined } from '@ant-design/icons';
import { Card, Flex, Skeleton, Table } from 'antd';
import { useTranslation } from 'react-i18next';

import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { useKeyboardScrollableTable } from '@/shared/hooks/use-keyboard-scrollable-table';
import { useNow } from '@/shared/hooks/use-now';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { isSameDay } from '@/shared/lib/format';
import { DateTime } from '@/shared/ui/date-time';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';

import { useRecentAuditLogsQuery } from '../api/audit-log-queries';
import type { AuditLog } from '../model/audit-log';
import { MethodTag, PreviewTag, StatusCodeTag } from './audit-log-tags';
import styles from './recent-audit-logs.module.css';

/** 总览里显示的条数 */
const RECENT_LIMIT = 8;

/** 最近的几条操作日志(管理员) */
export function RecentAuditLogs() {
  const { t } = useTranslation('audit-logs');
  const logsQuery = useRecentAuditLogsQuery(RECENT_LIMIT);
  const now = useNow(60_000);
  const logs = logsQuery.data;
  const tableRef = useKeyboardScrollableTable<HTMLDivElement>(t('recent.title'));

  return (
    <Card
      title={t('recent.title')}
      extra={
        <LocalizedLink to={ROUTE_PATHS.auditLogs}>
          {t('recent.viewAll')} <RightOutlined aria-hidden />
        </LocalizedLink>
      }
      className={styles.card}
      styles={{ body: { padding: 0 } }}
    >
      {logs ? (
        <div ref={tableRef}>
          <Table<AuditLog>
            rowKey="id"
            size="middle"
            pagination={false}
            dataSource={logs}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: t('recent.empty') }}
            columns={[
              {
                key: 'time',
                title: t('columns.time'),
                render: (_, log) => (
                  <DateTime
                    value={log.createdAt}
                    hasSeconds
                    isTimeOnly={isSameDay(log.createdAt, now)}
                  />
                ),
              },
              {
                key: 'user',
                title: t('columns.user'),
                render: (_, log) => <MonoText>{log.user || '—'}</MonoText>,
              },
              {
                key: 'request',
                title: t('columns.request'),
                render: (_, log) => (
                  <Flex align="center" gap={8}>
                    <MethodTag method={log.method} />
                    <MonoText>{log.path}</MonoText>
                    <PreviewTag log={log} />
                  </Flex>
                ),
              },
              {
                key: 'status',
                title: t('columns.status'),
                align: 'end',
                render: (_, log) => <StatusCodeTag status={log.status} />,
              },
            ]}
          />
        </div>
      ) : logsQuery.isError ? (
        <ErrorState
          title={t('recent.errorTitle')}
          error={logsQuery.error}
          onRetry={() => void logsQuery.refetch()}
          isRetrying={logsQuery.isFetching}
        />
      ) : (
        <div className={styles.loading}>
          <Skeleton active paragraph={{ rows: 5 }} title={false} />
        </div>
      )}
    </Card>
  );
}

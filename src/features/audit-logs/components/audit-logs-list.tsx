import { AuditOutlined, DownOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Select, Skeleton, Table, Typography } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import { useKeyboardScrollableTable } from '@/shared/hooks/use-keyboard-scrollable-table';
import { DateTime } from '@/shared/ui/date-time';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorAlert } from '@/shared/ui/error-alert';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';
import { PageHeader } from '@/shared/ui/page-header';

import { useAuditLogsInfiniteQuery } from '../api/audit-log-queries';
import {
  AUDIT_LOG_PAGE_SIZE,
  filterAuditLogs,
  isAuditLogFiltered,
  METHODS,
  parseAuditLogFilters,
  serializeAuditLogFilters,
  STATUS_CLASSES,
  type AuditLog,
  type AuditLogFilters,
  isPluginPreview,
} from '../model/audit-log';
import { MethodTag, PreviewTag, StatusCodeTag } from './audit-log-tags';
import styles from './audit-logs-list.module.css';

/** 操作日志(管理员):时间倒序,向下加载更多,筛选已经加载的内容 */
export function AuditLogsList() {
  const { t } = useTranslation(['audit-logs', 'common']);
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = parseAuditLogFilters(searchParams);
  const logsQuery = useAuditLogsInfiniteQuery();
  const tableRef = useKeyboardScrollableTable<HTMLDivElement>(t('page.title'));
  const logs = useMemo(() => logsQuery.data?.pages.flat() ?? [], [logsQuery.data]);
  const users = useMemo(
    () =>
      [...new Set(logs.map((log) => log.user))].sort((left, right) => left.localeCompare(right)),
    [logs],
  );
  const { user, method, status } = filters;
  const visible = useMemo(
    () => filterAuditLogs(logs, { user, method, status }),
    [logs, user, method, status],
  );

  const updateFilters = (changes: Partial<AuditLogFilters>) => {
    setSearchParams(serializeAuditLogFilters({ ...filters, ...changes }), { replace: true });
  };

  const header = <PageHeader title={t('page.title')} description={t('page.description')} />;

  if (logsQuery.isPending) {
    return (
      <>
        {header}
        <Card>
          <Skeleton active paragraph={{ rows: 10 }} />
        </Card>
      </>
    );
  }
  // 加载更多失败时保留已经加载的内容,只在没有内容时整页显示出错
  if (logsQuery.isError && logs.length === 0) {
    return (
      <>
        {header}
        <Card>
          <ErrorState
            title={t('page.errorTitle')}
            error={logsQuery.error}
            onRetry={() => void logsQuery.refetch()}
            isRetrying={logsQuery.isFetching}
          />
        </Card>
      </>
    );
  }
  if (logs.length === 0) {
    return (
      <>
        {header}
        <Card>
          <EmptyState
            icon={<AuditOutlined aria-hidden />}
            title={t('page.emptyTitle')}
            description={t('page.emptyDescription')}
          />
        </Card>
      </>
    );
  }

  return (
    <>
      {header}
      <Flex gap={12} wrap className={styles.toolbar}>
        <Select<string>
          aria-label={t('filters.user')}
          value={user ?? ''}
          onChange={(value) => updateFilters({ user: value === '' ? null : value })}
          options={[
            { value: '', label: t('filters.allUsers') },
            ...users.map((name) => ({ value: name, label: name })),
          ]}
          showSearch
          className={styles.filter}
        />
        <Select<string>
          aria-label={t('filters.method')}
          value={method ?? ''}
          onChange={(value) => updateFilters({ method: value === '' ? null : value })}
          options={[
            { value: '', label: t('filters.allMethods') },
            ...METHODS.map((value) => ({ value, label: value })),
          ]}
          className={styles.filter}
        />
        <Select<string>
          aria-label={t('filters.status')}
          value={status ?? ''}
          onChange={(value) =>
            updateFilters({ status: STATUS_CLASSES.find((item) => item === value) ?? null })
          }
          options={[
            { value: '', label: t('filters.allStatuses') },
            ...STATUS_CLASSES.map((value) => ({
              value,
              label: t(`filters.statusClasses.${value}`),
            })),
          ]}
          className={styles.filter}
        />
      </Flex>
      <div ref={tableRef}>
        <Table<AuditLog>
          size="middle"
          rowKey="id"
          pagination={false}
          dataSource={visible}
          // 按设定的列宽排列:插件的路径很长,否则会把时间和用户挤得断行
          tableLayout="fixed"
          scroll={{ x: 1240 }}
          className={styles.table}
          locale={{
            emptyText: (
              <EmptyState
                icon={<SearchOutlined aria-hidden />}
                title={t('filters.noMatchTitle')}
                description={t('filters.noMatchDescription')}
                action={
                  <Typography.Link
                    onClick={() => updateFilters({ user: null, method: null, status: null })}
                  >
                    {t('common:actions.clearFilters')}
                  </Typography.Link>
                }
              />
            ),
          }}
          footer={() => (
            <Flex vertical align="center" gap={8}>
              {logsQuery.isFetchNextPageError ? (
                <ErrorAlert error={logsQuery.error} title={t('page.loadMoreFailed')} />
              ) : null}
              {logsQuery.hasNextPage ? (
                <Button
                  icon={<DownOutlined aria-hidden />}
                  loading={logsQuery.isFetchingNextPage}
                  onClick={() => void logsQuery.fetchNextPage()}
                >
                  {t('page.loadMore', { count: AUDIT_LOG_PAGE_SIZE })}
                </Button>
              ) : (
                <Typography.Text type="secondary">{t('page.end')}</Typography.Text>
              )}
              <Typography.Text type="secondary">
                {isAuditLogFiltered(filters)
                  ? t('page.filteredCount', { count: visible.length, total: logs.length })
                  : t('page.count', { count: logs.length })}
              </Typography.Text>
            </Flex>
          )}
          columns={[
            {
              key: 'time',
              title: t('columns.time'),
              width: 190,
              render: (_, log) => <DateTime value={log.createdAt} hasSeconds />,
            },
            {
              key: 'user',
              title: t('columns.user'),
              width: 120,
              render: (_, log) => <MonoText>{log.user}</MonoText>,
            },
            {
              key: 'method',
              title: t('columns.method'),
              width: 100,
              render: (_, log) => <MethodTag method={log.method} />,
            },
            {
              key: 'path',
              title: t('columns.path'),
              width: 300,
              render: (_, log) => <MonoText isEllipsis>{log.path}</MonoText>,
            },
            {
              key: 'status',
              title: t('columns.status'),
              width: 90,
              render: (_, log) => <StatusCodeTag status={log.status} />,
            },
            {
              key: 'detail',
              title: t('columns.detail'),
              // 后端生成的说明,原样显示。预览没有说明,标明它没有修改内容
              render: (_, log) =>
                isPluginPreview(log) ? (
                  <PreviewTag log={log} />
                ) : (
                  (log.detail ?? <Typography.Text type="secondary">—</Typography.Text>)
                ),
            },
            {
              key: 'ip',
              title: t('columns.ip'),
              width: 150,
              render: (_, log) => <MonoText>{log.ip}</MonoText>,
            },
          ]}
        />
      </div>
    </>
  );
}

import {
  DeleteOutlined,
  InfoCircleOutlined,
  LinkOutlined,
  PlusOutlined,
  SearchOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import {
  App,
  Button,
  Card,
  Flex,
  Input,
  Select,
  Skeleton,
  Table,
  Tooltip,
  Typography,
  type TableProps,
} from 'antd';
import { useDeferredValue, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import {
  CERTIFICATE_STATUS_TAGS,
  CERTIFICATE_STATUSES,
  CertificateStatusTag,
  countCertificates,
  getCertificateStatus,
  getStatusSeverity,
  indexCertificates,
  isAttentionStatus,
  RetryCertificateButton,
  RetryFailedCertificatesButton,
  useSiteCertificatesQuery,
  type Certificate,
  type CertificateStatus,
} from '@/features/certificates';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { formatDate } from '@/shared/lib/format';
import { DateTime } from '@/shared/ui/date-time';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';

import { useRemoveDomainsMutation } from '../api/site-queries';
import type { Site } from '../model/site';
import { AddDomainsModal } from './add-domains-modal';
import { MoveDomainsModal } from './move-domains-modal';
import styles from './site-domains.module.css';

type StatusFilter = 'all' | 'attention' | CertificateStatus;

interface DomainRow {
  domain: string;
  certificate: Certificate | undefined;
  status: CertificateStatus;
}

const TABLE_HEIGHT = 560;

function parseStatusFilter(value: string | null): StatusFilter {
  if (value === 'attention') {
    return 'attention';
  }
  return CERTIFICATE_STATUSES.find((status) => status === value) ?? 'all';
}

function FailureReason({ reason }: { reason: string | null }) {
  const { t } = useTranslation(['sites', 'status', 'common']);
  const [isExpanded, setIsExpanded] = useState(false);
  if (!reason) {
    return <Typography.Text type="secondary">—</Typography.Text>;
  }
  // 失败原因由后端生成,原样显示,可以展开和复制
  return (
    <Flex gap={4} align="flex-start" className={styles.reason}>
      <Typography.Text
        className={styles.mono}
        ellipsis={isExpanded ? false : { tooltip: reason }}
        copyable={isExpanded ? { text: reason } : false}
      >
        {reason}
      </Typography.Text>
      <Typography.Link onClick={() => setIsExpanded((value) => !value)} className={styles.more}>
        {isExpanded ? t('domains.showLess') : t('domains.showMore')}
      </Typography.Link>
    </Flex>
  );
}

export interface SiteDomainsProps {
  site: Site;
}

/**
 * 域名与证书。上万行时用虚拟滚动;搜索和状态筛选写在地址里。
 * 有证书在等待签发时,证书的状态定时刷新。
 */
export function SiteDomains({ site }: SiteDomainsProps) {
  const { t } = useTranslation(['sites', 'status', 'common']);
  const { modal, message } = App.useApp();
  const describeError = useApiErrorText();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const statusFilter = parseStatusFilter(searchParams.get('status'));
  const deferredQuery = useDeferredValue(query);
  const certificatesQuery = useSiteCertificatesQuery(site.id);
  const removeDomains = useRemoveDomainsMutation(site.id);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [movingDomains, setMovingDomains] = useState<string[]>([]);
  const [isAdding, setIsAdding] = useState(false);

  const certificateIndex = useMemo(
    () => indexCertificates(certificatesQuery.data ?? []),
    [certificatesQuery.data],
  );
  const counts = useMemo(
    () => countCertificates(site.domains, certificateIndex),
    [site.domains, certificateIndex],
  );
  const allRows = useMemo<DomainRow[]>(
    () =>
      site.domains
        .map((domain) => {
          const certificate = certificateIndex.get(domain);
          return { domain, certificate, status: getCertificateStatus(certificate) };
        })
        // 最严重的在前
        .sort(
          (left, right) =>
            getStatusSeverity(left.status) - getStatusSeverity(right.status) ||
            left.domain.localeCompare(right.domain),
        ),
    [site.domains, certificateIndex],
  );
  const rows = useMemo(() => {
    const normalized = deferredQuery.trim().toLowerCase();
    return allRows.filter(
      (row) =>
        (normalized === '' || row.domain.includes(normalized)) &&
        (statusFilter === 'all' ||
          (statusFilter === 'attention'
            ? isAttentionStatus(row.status)
            : row.status === statusFilter)),
    );
  }, [allRows, deferredQuery, statusFilter]);
  const retryableDomains = useMemo(
    () => allRows.filter((row) => row.certificate?.lastError).map((row) => row.domain),
    [allRows],
  );

  const updateParams = (changes: { q?: string; status?: StatusFilter }) => {
    const next = new URLSearchParams(searchParams);
    const nextQuery = changes.q ?? query;
    const nextStatus = changes.status ?? statusFilter;
    if (nextQuery === '') {
      next.delete('q');
    } else {
      next.set('q', nextQuery);
    }
    if (nextStatus === 'all') {
      next.delete('status');
    } else {
      next.set('status', nextStatus);
    }
    setSearchParams(next, { replace: true });
  };

  const confirmRemove = (domains: string[]) => {
    const title =
      domains.length === 1
        ? t('domains.removeTitle', { count: 1, domain: domains[0] })
        : t('domains.removeTitle', { count: domains.length });
    const instance = modal.confirm({
      title,
      content: t('domains.removeDescription'),
      okText: t('domains.removeConfirm'),
      okButtonProps: { danger: true },
      cancelText: t('domains.cancel'),
      onOk: async () => {
        const outcome = await removeDomains.mutateAsync({
          domains,
          onProgress: ({ completed, total }) =>
            instance.update({ content: t('domains.removeProgress', { completed, total }) }),
        });
        if (outcome.removed.length > 0) {
          void message.success(t('domains.removed', { count: outcome.removed.length }));
        }
        const firstFailure = outcome.failed[0];
        if (firstFailure) {
          void message.error(
            `${t('domains.removeFailed', { count: outcome.failed.length })}: ${describeError(firstFailure.error).message}`,
          );
        }
        setSelectedDomains((selected) =>
          selected.filter((domain) => !outcome.removed.includes(domain)),
        );
      },
    });
  };

  if (site.domains.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<LinkOutlined aria-hidden />}
          title={t('domains.emptyTitle')}
          description={t('domains.emptyDescription')}
          action={
            <Button
              type="primary"
              icon={<PlusOutlined aria-hidden />}
              onClick={() => setIsAdding(true)}
            >
              {t('domains.add')}
            </Button>
          }
        />
        <AddDomainsModal siteId={site.id} isOpen={isAdding} onClose={() => setIsAdding(false)} />
      </Card>
    );
  }

  const columns: TableProps<DomainRow>['columns'] = [
    {
      key: 'domain',
      title: t('domains.columns.domain'),
      width: 240,
      render: (_, row) => <MonoText isEllipsis>{row.domain}</MonoText>,
    },
    {
      key: 'certificate',
      title: t('domains.columns.certificate'),
      width: 190,
      render: (_, row) => <CertificateStatusTag status={row.status} />,
    },
    {
      key: 'expires',
      title: t('domains.columns.expires'),
      width: 124,
      render: (_, row) =>
        row.certificate?.expiresAt ? (
          <Typography.Text type={row.status === 'expired' ? 'danger' : undefined}>
            <time dateTime={row.certificate.expiresAt}>
              {formatDate(row.certificate.expiresAt)}
            </time>
          </Typography.Text>
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
        ),
    },
    {
      key: 'nextAttempt',
      title: t('domains.columns.nextAttempt'),
      width: 160,
      render: (_, row) =>
        row.certificate?.nextAttemptAt && row.status !== 'active' ? (
          <DateTime value={row.certificate.nextAttemptAt} />
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
        ),
    },
    {
      key: 'reason',
      title: t('domains.columns.reason'),
      width: 236,
      render: (_, row) => <FailureReason reason={row.certificate?.lastError ?? null} />,
    },
    {
      key: 'actions',
      title: t('domains.columns.actions'),
      width: 150,
      fixed: 'right',
      align: 'right',
      render: (_, row) => (
        <Flex justify="flex-end" gap={4}>
          <RetryCertificateButton siteId={site.id} certificate={row.certificate} />
          <Tooltip title={t('domains.move')}>
            <Button
              size="small"
              type="text"
              icon={<SwapOutlined aria-hidden />}
              aria-label={t('domains.moveDomain', { domain: row.domain })}
              onClick={() => setMovingDomains([row.domain])}
            />
          </Tooltip>
          <Tooltip title={t('domains.remove')}>
            <Button
              size="small"
              type="text"
              danger
              icon={<DeleteOutlined aria-hidden />}
              aria-label={t('domains.removeDomain', { domain: row.domain })}
              onClick={() => confirmRemove([row.domain])}
            />
          </Tooltip>
        </Flex>
      ),
    },
  ];

  const statusOptions: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: t('domains.statusAll') },
    { value: 'attention', label: t('domains.statusAttention') },
    ...CERTIFICATE_STATUSES.map((status) => ({
      value: status,
      label: t(`status:${CERTIFICATE_STATUS_TAGS[status]}`),
    })),
  ];

  return (
    <>
      <Flex justify="space-between" gap={12} wrap className={styles.toolbar}>
        <Flex gap={12} wrap>
          <Input
            allowClear
            prefix={<SearchOutlined aria-hidden />}
            placeholder={t('domains.searchPlaceholder')}
            aria-label={t('domains.searchPlaceholder')}
            value={query}
            onChange={(event) => updateParams({ q: event.target.value })}
            className={styles.search}
          />
          <Select<StatusFilter>
            aria-label={t('domains.statusLabel')}
            value={statusFilter}
            onChange={(status) => updateParams({ status })}
            options={statusOptions}
            className={styles.filter}
          />
        </Flex>
        <Flex gap={8} wrap>
          <RetryFailedCertificatesButton
            siteId={site.id}
            count={counts.retryable}
            domains={retryableDomains}
          />
          <Button
            type="primary"
            icon={<PlusOutlined aria-hidden />}
            onClick={() => setIsAdding(true)}
          >
            {t('domains.add')}
          </Button>
        </Flex>
      </Flex>

      {selectedDomains.length > 0 ? (
        <Flex align="center" gap={12} wrap className={styles.selectionBar} role="status">
          <Typography.Text strong>
            {t('domains.selected', { count: selectedDomains.length })}
          </Typography.Text>
          <Button
            size="small"
            icon={<SwapOutlined aria-hidden />}
            onClick={() => setMovingDomains(selectedDomains)}
          >
            {t('domains.moveSelected')}
          </Button>
          <Button
            size="small"
            danger
            icon={<DeleteOutlined aria-hidden />}
            onClick={() => confirmRemove(selectedDomains)}
          >
            {t('domains.removeSelected')}
          </Button>
          <Button size="small" type="link" onClick={() => setSelectedDomains([])}>
            {t('domains.clearSelection')}
          </Button>
        </Flex>
      ) : null}

      {certificatesQuery.isPending ? (
        <Card>
          <Skeleton active paragraph={{ rows: 10 }} />
        </Card>
      ) : certificatesQuery.isError ? (
        <Card>
          <ErrorState
            title={t('domains.certificatesErrorTitle')}
            error={certificatesQuery.error}
            onRetry={() => void certificatesQuery.refetch()}
            isRetrying={certificatesQuery.isFetching}
          />
        </Card>
      ) : (
        <Table<DomainRow>
          size="middle"
          rowKey="domain"
          columns={columns}
          dataSource={rows}
          pagination={false}
          virtual
          scroll={{ x: 1140, y: TABLE_HEIGHT }}
          rowSelection={{
            selectedRowKeys: selectedDomains,
            onChange: (keys) => setSelectedDomains(keys.map(String)),
            getTitleCheckboxProps: () => ({
              'aria-label': t('domains.selected', { count: rows.length }),
            }),
            getCheckboxProps: (row) => ({ 'aria-label': row.domain }),
          }}
          locale={{
            emptyText: (
              <EmptyState
                icon={<SearchOutlined aria-hidden />}
                title={t('domains.noMatchTitle')}
                description={t('domains.noMatchDescription')}
                action={
                  <Typography.Link onClick={() => updateParams({ q: '', status: 'all' })}>
                    {t('common:actions.clearFilters')}
                  </Typography.Link>
                }
              />
            ),
          }}
          footer={() => (
            <Flex justify="space-between" gap={16} wrap>
              <Typography.Text type="secondary">
                {t('domains.footer', { shown: rows.length, total: site.domains.length })}
              </Typography.Text>
              <Typography.Text type="secondary">
                <InfoCircleOutlined aria-hidden /> {t('domains.cooldownNote')}
              </Typography.Text>
            </Flex>
          )}
          className={styles.table}
        />
      )}

      <AddDomainsModal siteId={site.id} isOpen={isAdding} onClose={() => setIsAdding(false)} />
      <MoveDomainsModal
        siteId={site.id}
        domains={movingDomains}
        onClose={() => setMovingDomains([])}
        onMoved={() => {
          setSelectedDomains((selected) =>
            selected.filter((domain) => !movingDomains.includes(domain)),
          );
          setMovingDomains([]);
        }}
      />
    </>
  );
}

import { CheckCircleOutlined, ExclamationCircleOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Card, Flex, Skeleton, Table, Tag, Typography } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import {
  CertificateStatusTag,
  getCertificateStatus,
  RetryCertificateButton,
  sortBySeverity,
  useAttentionCertificatesInfiniteQuery,
  type SiteCertificate,
} from '@/features/certificates';
import { buildSitePath } from '@/shared/config/route-paths';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorAlert } from '@/shared/ui/error-alert';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';

import styles from './attention-certificates.module.css';

function buildDomainsPath(siteId: number, params: Record<string, string>): string {
  return `${buildSitePath(siteId, 'domains')}?${new URLSearchParams(params).toString()}`;
}

export interface AttentionCertificatesProps {
  /** 需要处理的总数。接口不返回总数,由总览里的数量相加得到 */
  total: number;
  /** 重试已经提交以后,刷新总览的数量 */
  onRetried: () => void;
}

/** 需要处理的证书:签发失败、已过期、域名没有解析好、续期失败。已经加载的按严重程度排序 */
export function AttentionCertificates({ total, onRetried }: AttentionCertificatesProps) {
  const { t } = useTranslation('dashboard');
  const certificatesQuery = useAttentionCertificatesInfiniteQuery();
  const certificates = useMemo(
    () => sortBySeverity(certificatesQuery.data?.pages.flat() ?? []),
    [certificatesQuery.data],
  );
  const hasMore = certificatesQuery.hasNextPage;
  // 全部属于同一个站点时,可以到站点里统一处理
  const onlySite =
    !hasMore &&
    certificates.length > 0 &&
    certificates.every((item) => item.siteId === certificates[0]?.siteId)
      ? certificates[0]
      : undefined;

  let content;
  if (!certificatesQuery.data) {
    content = certificatesQuery.isError ? (
      <ErrorState
        title={t('attention.errorTitle')}
        error={certificatesQuery.error}
        onRetry={() => void certificatesQuery.refetch()}
        isRetrying={certificatesQuery.isFetching}
      />
    ) : (
      <div className={styles.padded}>
        <Skeleton active paragraph={{ rows: 4 }} title={false} />
      </div>
    );
  } else if (certificates.length === 0) {
    content = (
      <EmptyState
        icon={<CheckCircleOutlined aria-hidden />}
        title={t('attention.clearTitle')}
        description={t('attention.clearDescription')}
      />
    );
  } else {
    content = (
      <>
        <Table<SiteCertificate>
          rowKey="id"
          size="middle"
          pagination={false}
          dataSource={certificates}
          // 宽屏时占满卡片,原因换行;窄屏时横向滚动
          scroll={{ x: 960 }}
          columns={[
            {
              key: 'domain',
              title: t('attention.columns.domain'),
              className: styles.noWrap,
              render: (_, item) => <MonoText>{item.domain}</MonoText>,
            },
            {
              key: 'site',
              title: t('attention.columns.site'),
              className: styles.noWrap,
              render: (_, item) => (
                <LocalizedLink to={buildSitePath(item.siteId)}>{item.siteName}</LocalizedLink>
              ),
            },
            {
              key: 'certificate',
              title: t('attention.columns.certificate'),
              className: styles.noWrap,
              render: (_, item) => <CertificateStatusTag status={getCertificateStatus(item)} />,
            },
            {
              key: 'reason',
              title: t('attention.columns.reason'),
              className: styles.reasonColumn,
              // 失败原因由后端生成,原样显示
              render: (_, item) =>
                item.lastError ? (
                  <Typography.Paragraph
                    type="secondary"
                    className={styles.reason}
                    ellipsis={{ rows: 2, tooltip: item.lastError }}
                  >
                    {item.lastError}
                  </Typography.Paragraph>
                ) : (
                  <Typography.Text type="secondary">—</Typography.Text>
                ),
            },
            {
              key: 'actions',
              title: t('attention.columns.actions'),
              align: 'end',
              render: (_, item) => (
                <Flex justify="flex-end" align="center" gap={4}>
                  <RetryCertificateButton
                    siteId={item.siteId}
                    certificate={item}
                    onRetried={onRetried}
                  />
                  <LocalizedLink
                    to={buildDomainsPath(item.siteId, { q: item.domain })}
                    aria-label={t('attention.viewLabel', { domain: item.domain })}
                  >
                    {t('attention.view')}
                  </LocalizedLink>
                </Flex>
              ),
            },
          ]}
        />
        {hasMore || certificatesQuery.isFetchNextPageError || onlySite ? (
          <Flex vertical gap={8} className={styles.footer}>
            {certificatesQuery.isFetchNextPageError ? (
              <ErrorAlert title={t('attention.loadMoreFailed')} error={certificatesQuery.error} />
            ) : null}
            {hasMore ? (
              <Flex align="center" gap={12} wrap>
                <Typography.Text type="secondary">
                  {t('attention.loaded', {
                    count: certificates.length,
                    total: Math.max(total, certificates.length),
                  })}
                </Typography.Text>
                <Button
                  loading={certificatesQuery.isFetchingNextPage}
                  onClick={() => void certificatesQuery.fetchNextPage()}
                >
                  {t('attention.loadMore')}
                </Button>
              </Flex>
            ) : null}
            {onlySite ? (
              <LocalizedLink to={buildDomainsPath(onlySite.siteId, { status: 'attention' })}>
                {t('attention.viewAllInSite', {
                  count: certificates.length,
                  site: onlySite.siteName,
                })}{' '}
                <RightOutlined aria-hidden />
              </LocalizedLink>
            ) : null}
          </Flex>
        ) : null}
      </>
    );
  }

  return (
    <Card
      title={t('attention.title')}
      extra={
        total > 0 ? (
          <Tag variant="outlined" color="warning" icon={<ExclamationCircleOutlined aria-hidden />}>
            {t('attention.items', { count: total })}
          </Tag>
        ) : null
      }
      styles={{ body: { padding: 0 } }}
    >
      {content}
    </Card>
  );
}

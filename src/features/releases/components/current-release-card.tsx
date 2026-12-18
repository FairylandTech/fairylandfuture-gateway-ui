import { CloudUploadOutlined, RightOutlined } from '@ant-design/icons';
import { Card, Descriptions, Flex, Skeleton, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { buildSitePath } from '@/shared/config/route-paths';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { useLanguage } from '@/shared/i18n/use-language';
import { formatBytes, formatNumber } from '@/shared/lib/format';
import { DateTime } from '@/shared/ui/date-time';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { StatusTag } from '@/shared/ui/status-tag';

import { useReleasesQuery } from '../api/release-queries';
import { shortenHash } from '../model/release';
import styles from './releases-panel.module.css';

export interface CurrentReleaseCardProps {
  siteId: number;
}

/** 站点概览里的当前发布版本 */
export function CurrentReleaseCard({ siteId }: CurrentReleaseCardProps) {
  const { t } = useTranslation('releases');
  const language = useLanguage();
  const releasesQuery = useReleasesQuery(siteId);
  const current = releasesQuery.data?.find((release) => release.isCurrent);
  return (
    <Card
      title={t('current.title')}
      extra={
        <LocalizedLink to={buildSitePath(siteId, 'releases')}>
          {t('current.link')} <RightOutlined aria-hidden />
        </LocalizedLink>
      }
      className={styles.card}
    >
      {releasesQuery.isPending ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : releasesQuery.isError ? (
        <ErrorState error={releasesQuery.error} onRetry={() => void releasesQuery.refetch()} />
      ) : current ? (
        <Flex vertical gap={12}>
          <Flex align="center" gap={8}>
            <Typography.Title level={3} className={styles.dropTitle}>
              #{current.number}
            </Typography.Title>
            <StatusTag status="releaseInUse" />
          </Flex>
          <Descriptions
            column={1}
            size="small"
            colon={false}
            items={[
              {
                key: 'size',
                label: t('current.size'),
                children: t('current.sizeValue', {
                  size: formatBytes(current.size, language),
                  files: formatNumber(current.fileCount, language),
                }),
              },
              {
                key: 'sha',
                label: t('list.columns.sha256'),
                children: (
                  <Typography.Text className={styles.mono}>
                    {shortenHash(current.sha256)}
                  </Typography.Text>
                ),
              },
              {
                key: 'published',
                label: t('list.columns.published'),
                children: <DateTime value={current.createdAt} />,
              },
            ]}
          />
        </Flex>
      ) : (
        <EmptyState
          icon={<CloudUploadOutlined aria-hidden />}
          title={t('current.emptyTitle')}
          description={t('current.emptyDescription')}
        />
      )}
    </Card>
  );
}

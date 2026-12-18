import { RightOutlined } from '@ant-design/icons';
import { Card, Flex, Skeleton, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { CertificateStatusTag, getCertificateStatus } from '@/features/certificates';
import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';
import { StatusTag } from '@/shared/ui/status-tag';

import { useSystemStatusQuery } from '../api/system-queries';
import { isStagingAcmeDirectory } from '../model/system-status';
import styles from './system-health-card.module.css';

interface HealthRow {
  key: string;
  label: ReactNode;
  value: ReactNode;
}

/** 总览里的系统健康(管理员):每项一行,详细内容在系统状态页 */
export function SystemHealthCard() {
  const { t } = useTranslation('system');
  const statusQuery = useSystemStatusQuery();
  const status = statusQuery.data;

  let content: ReactNode;
  if (status) {
    const admin = status.adminDomain;
    const rows: HealthRow[] = [
      {
        key: 'kong',
        label: t('kong.title'),
        value: <StatusTag status={status.isKongReachable ? 'kongHealthy' : 'kongUnreachable'} />,
      },
      {
        key: 'config',
        label: t('config.title'),
        value: status.isKongReachable ? (
          <StatusTag status={status.isInSync ? 'configInSync' : 'configOutOfSync'} />
        ) : (
          <Typography.Text type="secondary">{t('config.unknown')}</Typography.Text>
        ),
      },
      {
        key: 'acme',
        label: t('acme.title'),
        value: <StatusTag status={status.acme.isEnabled ? 'acmeEnabled' : 'acmeDisabled'} />,
      },
      {
        key: 'authority',
        label: t('acme.authority'),
        value: (
          <StatusTag
            status={
              isStagingAcmeDirectory(status.acme.directory) ? 'acmeStaging' : 'acmeProduction'
            }
          />
        ),
      },
      {
        key: 'admin',
        label: (
          <Flex vertical>
            <span>{t('admin.title')}</span>
            {admin ? <MonoText type="secondary">{admin.domain}</MonoText> : null}
          </Flex>
        ),
        value: !admin ? (
          <Typography.Text type="secondary">{t('admin.notSetShort')}</Typography.Text>
        ) : admin.certificate ? (
          <CertificateStatusTag status={getCertificateStatus(admin.certificate)} />
        ) : (
          <Typography.Text type="secondary">{t('admin.notRequested')}</Typography.Text>
        ),
      },
    ];
    content = (
      <dl className={styles.rows}>
        {rows.map((row) => (
          <div key={row.key} className={styles.row}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    );
  } else if (statusQuery.isError) {
    content = (
      <ErrorState
        title={t('page.errorTitle')}
        error={statusQuery.error}
        onRetry={() => void statusQuery.refetch()}
        isRetrying={statusQuery.isFetching}
      />
    );
  } else {
    content = (
      <div className={styles.loading}>
        <Skeleton active paragraph={{ rows: 4 }} title={false} />
      </div>
    );
  }

  return (
    <Card
      title={t('health.cardTitle')}
      extra={
        <LocalizedLink to={ROUTE_PATHS.system}>
          {t('page.title')} <RightOutlined aria-hidden />
        </LocalizedLink>
      }
      className={styles.card}
      styles={{ body: { padding: 0 } }}
    >
      {content}
    </Card>
  );
}

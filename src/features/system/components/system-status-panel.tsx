import { ReloadOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Col, Descriptions, Flex, Row, Skeleton, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { CertificateStatusTag, getCertificateStatus } from '@/features/certificates';
import { hasErrorCode } from '@/shared/api/api-error';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { formatDate, formatTime } from '@/shared/lib/format';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';
import { PageHeader } from '@/shared/ui/page-header';
import { StatusTag } from '@/shared/ui/status-tag';

import { useRetryAdminCertificateMutation, useSystemStatusQuery } from '../api/system-queries';
import { isStagingAcmeDirectory, type SystemStatus } from '../model/system-status';
import styles from './system-status-panel.module.css';

function AdminDomainCard({ status }: { status: SystemStatus }) {
  const { t } = useTranslation('system');
  const { message } = App.useApp();
  const describeError = useApiErrorText();
  const retry = useRetryAdminCertificateMutation();
  const admin = status.adminDomain;
  if (!admin) {
    return (
      <Card title={t('admin.title')} className={styles.card}>
        <Typography.Paragraph type="secondary">{t('admin.notSet')}</Typography.Paragraph>
      </Card>
    );
  }
  const certificate = admin.certificate;
  const handleRetry = () => {
    retry.mutate(undefined, {
      onSuccess: () => {
        void message.success(t('admin.retryQueued'));
      },
      onError: (error) => {
        if (hasErrorCode(error, 'RETRY_COOLDOWN')) {
          void message.warning(describeError(error).message);
          return;
        }
        void message.error(describeError(error).message);
      },
    });
  };
  return (
    <Card
      title={t('admin.title')}
      extra={
        certificate ? <CertificateStatusTag status={getCertificateStatus(certificate)} /> : null
      }
      className={styles.card}
    >
      <Descriptions
        column={1}
        size="small"
        colon={false}
        items={[
          {
            key: 'domain',
            label: t('admin.domain'),
            children: <MonoText isCopyable>{admin.domain}</MonoText>,
          },
          {
            key: 'allow',
            label: t('admin.allow'),
            children:
              admin.allow.length > 0 ? (
                <MonoText>{admin.allow.join(', ')}</MonoText>
              ) : (
                <Typography.Text type="secondary">{t('admin.allowEmpty')}</Typography.Text>
              ),
          },
          {
            key: 'certificate',
            label: t('admin.certificate'),
            children: !certificate ? (
              <Typography.Text type="secondary">{t('admin.notRequested')}</Typography.Text>
            ) : (
              <Flex vertical gap={4} align="flex-start">
                <span>
                  {certificate.expiresAt
                    ? t('admin.activeUntil', { date: formatDate(certificate.expiresAt) })
                    : t('admin.notIssued')}
                </span>
                {certificate.lastError ? (
                  <>
                    <Typography.Text type="danger" className={styles.mono}>
                      {certificate.lastError}
                    </Typography.Text>
                    <Button
                      size="small"
                      icon={<ReloadOutlined aria-hidden />}
                      loading={retry.isPending}
                      onClick={handleRetry}
                    >
                      {t('admin.retry')}
                    </Button>
                  </>
                ) : null}
              </Flex>
            ),
          },
        ]}
      />
    </Card>
  );
}

/** 系统状态(管理员)。定时刷新,页面不可见时暂停 */
export function SystemStatusPanel() {
  const { t } = useTranslation('system');
  const statusQuery = useSystemStatusQuery();
  const status = statusQuery.data;

  const header = (
    <PageHeader
      title={t('page.title')}
      description={t('page.description')}
      extra={
        <Flex align="center" gap={12} wrap>
          {statusQuery.dataUpdatedAt > 0 ? (
            <Typography.Text type="secondary">
              {t('page.refreshedAt', { time: formatTime(statusQuery.dataUpdatedAt) })}
            </Typography.Text>
          ) : null}
          <Button
            icon={<ReloadOutlined aria-hidden />}
            loading={statusQuery.isFetching}
            onClick={() => void statusQuery.refetch()}
          >
            {t('page.refresh')}
          </Button>
        </Flex>
      }
    />
  );

  if (!status) {
    return (
      <>
        {header}
        {statusQuery.isError ? (
          <Card>
            <ErrorState
              title={t('page.errorTitle')}
              error={statusQuery.error}
              onRetry={() => void statusQuery.refetch()}
              isRetrying={statusQuery.isFetching}
            />
          </Card>
        ) : (
          <Row gutter={[16, 16]}>
            {[0, 1, 2, 3].map((index) => (
              <Col key={index} xs={24} lg={12}>
                <Card>
                  <Skeleton active paragraph={{ rows: 2 }} />
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </>
    );
  }

  const isStaging = isStagingAcmeDirectory(status.acme.directory);
  return (
    <>
      {header}
      <Flex vertical gap={16}>
        {statusQuery.isError ? (
          <ErrorState title={t('page.errorTitle')} error={statusQuery.error} />
        ) : null}
        {!status.isKongReachable ? (
          <Alert
            type="error"
            showIcon
            title={t('alerts.kongDownTitle')}
            description={t('alerts.kongDownDescription')}
          />
        ) : !status.isInSync ? (
          <Alert
            type="warning"
            showIcon
            title={t('alerts.driftTitle')}
            description={t('alerts.driftDescription')}
          />
        ) : null}
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <Card
              title={t('kong.title')}
              extra={
                <StatusTag status={status.isKongReachable ? 'kongHealthy' : 'kongUnreachable'} />
              }
              className={styles.card}
            >
              {status.isKongReachable ? t('kong.reachable') : t('kong.unreachable')}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              title={t('config.title')}
              extra={
                status.isKongReachable ? (
                  <StatusTag status={status.isInSync ? 'configInSync' : 'configOutOfSync'} />
                ) : (
                  <Typography.Text type="secondary">{t('config.unknown')}</Typography.Text>
                )
              }
              className={styles.card}
            >
              {!status.isKongReachable
                ? t('config.unknownDescription')
                : status.isInSync
                  ? t('config.inSync')
                  : t('config.outOfSync')}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card
              title={t('acme.title')}
              extra={<StatusTag status={status.acme.isEnabled ? 'acmeEnabled' : 'acmeDisabled'} />}
              className={styles.card}
            >
              <Flex vertical gap={12}>
                {status.acme.isEnabled ? null : (
                  <Typography.Text type="secondary">{t('acme.disabled')}</Typography.Text>
                )}
                <Descriptions
                  column={1}
                  size="small"
                  colon={false}
                  items={[
                    {
                      key: 'ca',
                      label: t('acme.authority'),
                      children: <StatusTag status={isStaging ? 'acmeStaging' : 'acmeProduction'} />,
                    },
                    {
                      key: 'directory',
                      label: t('acme.directory'),
                      children: <MonoText>{status.acme.directory}</MonoText>,
                    },
                  ]}
                />
                {isStaging ? (
                  <Alert type="warning" showIcon title={t('acme.stagingWarning')} />
                ) : null}
              </Flex>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <AdminDomainCard status={status} />
          </Col>
        </Row>
      </Flex>
    </>
  );
}

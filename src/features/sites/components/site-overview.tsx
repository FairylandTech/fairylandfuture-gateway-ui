import {
  ExclamationCircleFilled,
  LinkOutlined,
  PlusOutlined,
  RightOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Card,
  Col,
  Descriptions,
  Flex,
  Row,
  Skeleton,
  Statistic,
  Table,
  Typography,
} from 'antd';
import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import {
  countCertificates,
  indexCertificates,
  useSiteCertificatesQuery,
} from '@/features/certificates';
import { buildSitePath } from '@/shared/config/route-paths';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { useLanguage } from '@/shared/i18n/use-language';
import { formatNumber } from '@/shared/lib/format';
import { ButtonLink } from '@/shared/ui/button-link';
import { DateTime } from '@/shared/ui/date-time';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';
import { StatusTag } from '@/shared/ui/status-tag';

import { summarizeRules, type Site, type SiteRule } from '../model/site';
import { RuleOptionTags } from './rule-tags';
import styles from './site-overview.module.css';

function CardLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <LocalizedLink to={to}>
      {children} <RightOutlined aria-hidden />
    </LocalizedLink>
  );
}

function DomainsCard({ site }: { site: Site }) {
  const { t } = useTranslation('sites');
  const language = useLanguage();
  const certificatesQuery = useSiteCertificatesQuery(site.id);
  const counts = useMemo(
    () => countCertificates(site.domains, indexCertificates(certificatesQuery.data ?? [])),
    [site.domains, certificatesQuery.data],
  );
  const domainsPath = buildSitePath(site.id, 'domains');

  if (site.domains.length === 0) {
    return (
      <Card title={t('overview.domainsCard')} className={styles.card}>
        <EmptyState
          icon={<LinkOutlined aria-hidden />}
          title={t('overview.emptyTitle')}
          description={t('overview.emptyDescription')}
          action={
            <ButtonLink to={domainsPath} type="primary" icon={<PlusOutlined aria-hidden />}>
              {t('overview.addDomains')}
            </ButtonLink>
          }
        />
      </Card>
    );
  }

  const segments = [
    { key: 'active', count: counts.active, className: styles.segmentActive },
    { key: 'pending', count: counts.pending, className: styles.segmentPending },
    { key: 'failed', count: counts.failed, className: styles.segmentFailed },
    { key: 'expired', count: counts.expired, className: styles.segmentExpired },
  ];

  return (
    <Card
      title={t('overview.domainsCard')}
      extra={<CardLink to={domainsPath}>{t('overview.manageDomains')}</CardLink>}
      className={styles.card}
    >
      {certificatesQuery.isPending ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : certificatesQuery.isError ? (
        <ErrorState
          error={certificatesQuery.error}
          onRetry={() => void certificatesQuery.refetch()}
        />
      ) : (
        <Flex vertical gap={16}>
          <Flex justify="space-between" align="flex-end" gap={16} wrap>
            <Statistic
              title={
                <>
                  <LinkOutlined aria-hidden /> {t('overview.domains')}
                </>
              }
              value={formatNumber(counts.total, language)}
              className={styles.statistic}
            />
            <Flex gap={16} wrap className={styles.legend}>
              <Typography.Text type="success">
                {t('overview.active')} <strong>{formatNumber(counts.active, language)}</strong>
              </Typography.Text>
              <span className={styles.pendingText}>
                {t('overview.pending')} <strong>{formatNumber(counts.pending, language)}</strong>
              </span>
              <Typography.Text type="danger">
                {t('overview.failed')} <strong>{formatNumber(counts.failed, language)}</strong>
              </Typography.Text>
              <Typography.Text type="danger">
                {t('overview.expired')} <strong>{formatNumber(counts.expired, language)}</strong>
              </Typography.Text>
            </Flex>
          </Flex>
          {/* 分段的状态条只是示意,数量在上面的文字里 */}
          <Flex className={styles.bar} aria-hidden="true">
            {segments
              .filter((segment) => segment.count > 0)
              .map((segment) => (
                <div
                  key={segment.key}
                  className={segment.className}
                  style={{ flexGrow: segment.count }}
                />
              ))}
          </Flex>
          {counts.attention > 0 ? (
            <Alert
              type="warning"
              showIcon
              icon={<ExclamationCircleFilled aria-hidden />}
              title={t('overview.attention', {
                count: counts.attention,
                parts: new Intl.ListFormat(language, { type: 'conjunction' }).format(
                  (['failed', 'expired', 'waitingDns', 'renewalFailing'] as const)
                    .filter((part) => counts[part] > 0)
                    .map((part) => t(`overview.attentionParts.${part}`, { count: counts[part] })),
                ),
              })}
              description={
                <LocalizedLink to={`${domainsPath}?status=attention`}>
                  {t('overview.review')}
                </LocalizedLink>
              }
            />
          ) : null}
        </Flex>
      )}
    </Card>
  );
}

function RulesCard({ site }: { site: Site }) {
  const { t } = useTranslation('sites');
  return (
    <Card
      title={t('overview.rulesCard')}
      extra={<CardLink to={buildSitePath(site.id, 'rules')}>{t('overview.editRules')}</CardLink>}
      className={styles.card}
      styles={{ body: { padding: 0 } }}
    >
      <Table<SiteRule>
        size="middle"
        pagination={false}
        rowKey="ruleId"
        dataSource={site.rules}
        scroll={{ x: 720 }}
        columns={[
          {
            key: 'path',
            title: t('overview.columns.path'),
            render: (_, rule) => <MonoText>{rule.path}</MonoText>,
          },
          {
            key: 'type',
            title: t('overview.columns.type'),
            render: (_, rule) => (
              <StatusTag status={rule.type === 'PROXY' ? 'ruleProxy' : 'ruleStatic'} />
            ),
          },
          {
            key: 'target',
            title: t('overview.columns.target'),
            render: (_, rule) =>
              rule.type === 'PROXY' ? (
                <MonoText>{rule.upstream}</MonoText>
              ) : site.currentRelease !== null ? (
                t('overview.staticTarget', { number: site.currentRelease })
              ) : (
                <Typography.Text type="secondary">{t('overview.staticNoRelease')}</Typography.Text>
              ),
          },
          {
            key: 'options',
            title: t('overview.columns.options'),
            render: (_, rule) => <RuleOptionTags rule={rule} />,
          },
        ]}
      />
    </Card>
  );
}

function AccessCard({ site, accessKeyCount }: { site: Site; accessKeyCount: number | undefined }) {
  const { t } = useTranslation('sites');
  const summary = summarizeRules(site.rules);
  return (
    <Card
      title={t('overview.accessCard')}
      extra={<CardLink to={buildSitePath(site.id, 'plugins')}>{t('overview.edit')}</CardLink>}
      className={styles.card}
    >
      <Descriptions
        column={1}
        size="small"
        colon={false}
        items={[
          {
            key: 'allow',
            label: t('access.allowlist'),
            children:
              site.ipAllow.length > 0 ? (
                <MonoText>{site.ipAllow.join(', ')}</MonoText>
              ) : (
                <Typography.Text type="secondary">{t('overview.ipAllowEmpty')}</Typography.Text>
              ),
          },
          {
            key: 'deny',
            label: t('access.blocklist'),
            children:
              site.ipDeny.length > 0 ? (
                <MonoText>{site.ipDeny.join(', ')}</MonoText>
              ) : (
                <Typography.Text type="secondary">{t('overview.ipDenyEmpty')}</Typography.Text>
              ),
          },
          {
            key: 'keys',
            label: t('overview.accessKeys'),
            children: (
              <>
                {accessKeyCount === undefined
                  ? ''
                  : `${t('overview.accessKeyCount', { count: accessKeyCount })} · `}
                {summary.keyRequiredCount > 0
                  ? t('overview.keyRequiredOn', { count: summary.keyRequiredCount })
                  : t('overview.keyNotRequired')}
              </>
            ),
          },
          {
            key: 'rate',
            label: t('overview.rateLimit'),
            children:
              summary.rateLimitedCount > 0
                ? t('overview.rateLimitSummary', { count: summary.rateLimitedCount })
                : t('overview.rateLimitNone'),
          },
          {
            key: 'https',
            label: t('overview.https'),
            children: site.forceHttps ? (
              <StatusTag status="acmeEnabled" label={t('overview.httpsOn')} />
            ) : (
              <StatusTag status="acmeDisabled" label={t('overview.httpsOff')} />
            ),
          },
        ]}
      />
    </Card>
  );
}

function DetailsCard({ site }: { site: Site }) {
  const { t } = useTranslation('sites');
  return (
    <Card
      title={t('overview.detailsCard')}
      extra={<CardLink to={buildSitePath(site.id, 'settings')}>{t('overview.settings')}</CardLink>}
      className={styles.card}
    >
      <Descriptions
        column={1}
        size="small"
        colon={false}
        items={[
          {
            key: 'externalRef',
            label: t('overview.externalRef'),
            children: site.externalRef ? (
              <MonoText isCopyable>{site.externalRef}</MonoText>
            ) : (
              <Typography.Text type="secondary">{t('overview.notSet')}</Typography.Text>
            ),
          },
          { key: 'owner', label: t('overview.owner'), children: <MonoText>{site.owner}</MonoText> },
          {
            key: 'created',
            label: t('overview.created'),
            children: <DateTime value={site.createdAt} />,
          },
          {
            key: 'modified',
            label: t('overview.modified'),
            children: <DateTime value={site.updatedAt} />,
          },
        ]}
      />
    </Card>
  );
}

export interface SiteOverviewProps {
  site: Site;
  /** 当前发布版本的卡片,由发布版本模块提供 */
  releaseCard: ReactNode;
  /** 访问密钥的数量,还没有加载时为 undefined */
  accessKeyCount: number | undefined;
}

/** 站点概览:域名和证书状态、当前版本、规则、访问控制、详细信息 */
export function SiteOverview({ site, releaseCard, accessKeyCount }: SiteOverviewProps) {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} xl={15}>
        <DomainsCard site={site} />
      </Col>
      <Col xs={24} xl={9}>
        {releaseCard}
      </Col>
      <Col span={24}>
        <RulesCard site={site} />
      </Col>
      <Col xs={24} lg={12}>
        <AccessCard site={site} accessKeyCount={accessKeyCount} />
      </Col>
      <Col xs={24} lg={12}>
        <DetailsCard site={site} />
      </Col>
    </Row>
  );
}

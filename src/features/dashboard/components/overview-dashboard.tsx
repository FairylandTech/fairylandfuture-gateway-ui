import { GlobalOutlined, KeyOutlined, PlusOutlined, UserOutlined } from '@ant-design/icons';
import { Card, Col, Flex, Row, Skeleton, Tag } from 'antd';
import { useTranslation } from 'react-i18next';

import { RecentAuditLogs } from '@/features/audit-logs';
import { useIsAdmin } from '@/features/auth';
import { SystemHealthCard } from '@/features/system';
import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { CREATE_INTENT_STATE } from '@/shared/hooks/use-create-intent';
import { ButtonLink } from '@/shared/ui/button-link';
import { ErrorState } from '@/shared/ui/error-state';
import { PageHeader } from '@/shared/ui/page-header';

import { useOverviewQuery, useRefreshOverview } from '../api/overview-queries';
import { countAttention, isGatewayEmpty } from '../model/overview';
import { AttentionCertificates } from './attention-certificates';
import { GettingStarted } from './getting-started';
import { OverviewStats } from './overview-stats';

function LoadingCards() {
  return (
    <Flex vertical gap={16}>
      <Row gutter={[16, 16]}>
        {[0, 1, 2, 3].map((index) => (
          <Col key={index} xs={24} sm={12} xl={6}>
            <Card>
              <Skeleton active paragraph={{ rows: 1 }} />
            </Card>
          </Col>
        ))}
      </Row>
      <Card>
        <Skeleton active paragraph={{ rows: 4 }} />
      </Card>
    </Flex>
  );
}

/** 总览:管理员看到整个网关,普通用户看到自己的站点 */
export function OverviewDashboard() {
  const { t } = useTranslation('dashboard');
  const isAdmin = useIsAdmin();
  const overviewQuery = useOverviewQuery();
  const refreshOverview = useRefreshOverview();
  const overview = overviewQuery.data;

  const header = (
    <PageHeader
      title={t('page.title')}
      tags={
        <Tag
          variant="outlined"
          icon={isAdmin ? <GlobalOutlined aria-hidden /> : <UserOutlined aria-hidden />}
        >
          {isAdmin ? t('page.scopeGateway') : t('page.scopeMine')}
        </Tag>
      }
      description={isAdmin ? t('page.gatewayDescription') : t('page.mineDescription')}
      extra={
        <>
          <ButtonLink
            to={ROUTE_PATHS.apiKeys}
            state={CREATE_INTENT_STATE}
            icon={<KeyOutlined aria-hidden />}
          >
            {t('actions.createApiKey')}
          </ButtonLink>
          {isAdmin ? (
            <ButtonLink
              to={ROUTE_PATHS.upstreams}
              state={CREATE_INTENT_STATE}
              icon={<PlusOutlined aria-hidden />}
            >
              {t('actions.registerUpstream')}
            </ButtonLink>
          ) : null}
          <ButtonLink to={ROUTE_PATHS.newSite} type="primary" icon={<PlusOutlined aria-hidden />}>
            {t('actions.newSite')}
          </ButtonLink>
        </>
      }
    />
  );

  if (!overview) {
    return (
      <>
        {header}
        {overviewQuery.isError ? (
          <Card>
            <ErrorState
              title={t('page.errorTitle')}
              error={overviewQuery.error}
              onRetry={() => void overviewQuery.refetch()}
              isRetrying={overviewQuery.isFetching}
            />
          </Card>
        ) : (
          <LoadingCards />
        )}
      </>
    );
  }

  if (isGatewayEmpty(overview)) {
    return (
      <>
        {header}
        <GettingStarted hasUpstreams={overview.upstreams > 0} isAdmin={isAdmin} />
      </>
    );
  }

  return (
    <>
      {header}
      <Flex vertical gap={16}>
        <OverviewStats overview={overview} />
        <AttentionCertificates
          total={countAttention(overview.certificates)}
          onRetried={refreshOverview}
        />
        {isAdmin ? (
          <Row gutter={[16, 16]}>
            <Col xs={24} xl={15}>
              <RecentAuditLogs />
            </Col>
            <Col xs={24} xl={9}>
              <SystemHealthCard />
            </Col>
          </Row>
        ) : null}
      </Flex>
    </>
  );
}

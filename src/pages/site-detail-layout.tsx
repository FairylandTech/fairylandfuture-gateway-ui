import { GlobalOutlined } from '@ant-design/icons';
import { Card, Skeleton } from 'antd';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';

import { SiteHeader, useSiteQuery } from '@/features/sites';
import { isApiError } from '@/shared/api/api-error';
import { buildSitePath, ROUTE_PATHS } from '@/shared/config/route-paths';
import { usePageDetail } from '@/shared/hooks/page-detail-store';
import { useNumericParam } from '@/shared/hooks/use-numeric-param';
import { ButtonLink } from '@/shared/ui/button-link';
import { ErrorState } from '@/shared/ui/error-state';
import { StatusResult } from '@/shared/ui/status-result';

/** 站点详情:页头和标签页。普通用户访问别人的站点时后端返回 404,按“不存在”显示 */
export function SiteDetailLayout() {
  const { t } = useTranslation('sites');
  const siteId = useNumericParam('siteId');
  const siteQuery = useSiteQuery(siteId ?? 0);
  const site = siteQuery.data;
  usePageDetail(site ? { label: site.name, path: buildSitePath(site.id) } : null);

  if (siteId === null || (isApiError(siteQuery.error) && siteQuery.error.status === 404)) {
    return (
      <StatusResult
        icon={<GlobalOutlined aria-hidden />}
        title={t('detail.notFoundTitle')}
        description={t('detail.notFoundDescription')}
        actions={
          <ButtonLink to={ROUTE_PATHS.sites} type="primary">
            {t('detail.backToSites')}
          </ButtonLink>
        }
      />
    );
  }
  if (siteQuery.isError && !site) {
    return (
      <Card>
        <ErrorState
          title={t('detail.errorTitle')}
          error={siteQuery.error}
          onRetry={() => void siteQuery.refetch()}
          isRetrying={siteQuery.isFetching}
        />
      </Card>
    );
  }
  if (!site) {
    return (
      <>
        <Skeleton active title={{ width: 280 }} paragraph={{ rows: 2, width: [480, 600] }} />
        <Card>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </>
    );
  }
  return (
    <>
      <SiteHeader site={site} />
      <Outlet context={site} />
    </>
  );
}

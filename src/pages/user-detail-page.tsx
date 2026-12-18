import { UserOutlined } from '@ant-design/icons';
import { Card, Flex, Skeleton } from 'antd';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { UserApiKeysCard } from '@/features/api-keys';
import { useSitesQuery } from '@/features/sites';
import {
  UserDangerZone,
  UserHeader,
  UserRoleCard,
  useUserQuery,
  type OwnedSite,
  type UserDetailLocationState,
} from '@/features/users';
import { isApiError } from '@/shared/api/api-error';
import { buildUserPath, ROUTE_PATHS } from '@/shared/config/route-paths';
import { usePageDetail } from '@/shared/hooks/page-detail-store';
import { useNumericParam } from '@/shared/hooks/use-numeric-param';
import { ButtonLink } from '@/shared/ui/button-link';
import { ErrorState } from '@/shared/ui/error-state';
import { StatusResult } from '@/shared/ui/status-result';

/** 用户详情(管理员):角色和状态、API Key、删除 */
export function UserDetailPage() {
  const { t } = useTranslation('users');
  const userId = useNumericParam('userId');
  const userQuery = useUserQuery(userId ?? 0);
  const sitesQuery = useSitesQuery();
  const location = useLocation();
  const user = userQuery.data;
  usePageDetail(user ? { label: user.name, path: buildUserPath(user.id) } : null);
  const ownedSites = useMemo<OwnedSite[] | undefined>(
    () =>
      user && sitesQuery.data
        ? sitesQuery.data
            .filter((site) => site.owner === user.name)
            .map((site) => ({ id: site.id, name: site.name }))
        : undefined,
    [user, sitesQuery.data],
  );
  const shouldCreateKey =
    (location.state as UserDetailLocationState | null)?.shouldCreateKey === true;

  if (userId === null || (isApiError(userQuery.error) && userQuery.error.status === 404)) {
    return (
      <StatusResult
        icon={<UserOutlined />}
        title={t('detail.notFoundTitle')}
        description={t('detail.notFoundDescription')}
        actions={
          <ButtonLink to={ROUTE_PATHS.users} type="primary">
            {t('detail.backToUsers')}
          </ButtonLink>
        }
      />
    );
  }
  if (!user) {
    return userQuery.isError ? (
      <Card>
        <ErrorState
          title={t('detail.errorTitle')}
          error={userQuery.error}
          onRetry={() => void userQuery.refetch()}
          isRetrying={userQuery.isFetching}
        />
      </Card>
    ) : (
      <>
        <Skeleton active title={{ width: 240 }} paragraph={{ rows: 1, width: 320 }} />
        <Card>
          <Skeleton active paragraph={{ rows: 6 }} />
        </Card>
      </>
    );
  }
  return (
    <>
      <UserHeader user={user} ownedSiteCount={ownedSites?.length} />
      <Flex vertical gap={16}>
        <UserRoleCard user={user} />
        <UserApiKeysCard
          userId={user.id}
          userName={user.name}
          shouldStartCreating={shouldCreateKey}
        />
        <UserDangerZone user={user} ownedSites={ownedSites} />
      </Flex>
    </>
  );
}

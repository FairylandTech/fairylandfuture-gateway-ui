import { SearchOutlined, TeamOutlined, UserAddOutlined } from '@ant-design/icons';
import { Avatar, Button, Card, Flex, Skeleton, Table, Typography } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { buildUserPath } from '@/shared/config/route-paths';
import { useSearchQueryParam } from '@/shared/hooks/use-search-query-param';
import { LocalizedLink } from '@/shared/i18n/localized-link';
import { formatDate } from '@/shared/lib/format';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { ListSearchInput } from '@/shared/ui/list-search-input';
import { PageHeader } from '@/shared/ui/page-header';
import { StatusTag } from '@/shared/ui/status-tag';

import { useUsersQuery } from '../api/user-queries';
import { filterUsers, isBuiltInAdmin, sortUsers, type User } from '../model/user';
import { NewUserModal } from './new-user-modal';
import styles from './users.module.css';

/** 用户列表(管理员) */
export function UsersList() {
  const { t } = useTranslation(['users', 'common']);
  const usersQuery = useUsersQuery();
  const [query, setQuery] = useSearchQueryParam();
  const [isCreating, setIsCreating] = useState(false);

  const createButton = (
    <Button
      type="primary"
      icon={<UserAddOutlined aria-hidden />}
      onClick={() => setIsCreating(true)}
    >
      {t('create.button')}
    </Button>
  );
  const users = usersQuery.data ? sortUsers(usersQuery.data) : [];
  const matches = filterUsers(users, query);

  return (
    <>
      <PageHeader
        title={t('list.title')}
        description={t('list.description')}
        extra={createButton}
      />
      {usersQuery.isPending ? (
        <Card>
          <Skeleton active paragraph={{ rows: 4 }} />
        </Card>
      ) : usersQuery.isError ? (
        <Card>
          <ErrorState
            title={t('list.errorTitle')}
            error={usersQuery.error}
            onRetry={() => void usersQuery.refetch()}
            isRetrying={usersQuery.isFetching}
          />
        </Card>
      ) : (
        <>
          <ListSearchInput value={query} onChange={setQuery} label={t('list.searchPlaceholder')} />
          <Flex vertical gap={16}>
            <Table<User>
              size="middle"
              rowKey="id"
              pagination={false}
              dataSource={matches}
              locale={{
                emptyText: (
                  <EmptyState
                    icon={<SearchOutlined aria-hidden />}
                    title={t('list.noMatchTitle')}
                    description={t('list.noMatchDescription')}
                    action={
                      <Typography.Link onClick={() => setQuery('')}>
                        {t('common:actions.clearFilters')}
                      </Typography.Link>
                    }
                  />
                ),
              }}
              scroll={{ x: 720 }}
              className={styles.table}
              footer={() => (
                <Typography.Text type="secondary">
                  {matches.length === users.length
                    ? t('list.count', { count: users.length })
                    : t('list.filteredCount', { count: matches.length, total: users.length })}
                </Typography.Text>
              )}
              columns={[
                {
                  key: 'name',
                  title: t('list.columns.name'),
                  render: (_, user) => (
                    <Flex align="center" gap={8}>
                      <Avatar size="small" className={styles.avatar}>
                        {user.name.slice(0, 1).toUpperCase()}
                      </Avatar>
                      <LocalizedLink to={buildUserPath(user.id)} className={styles.mono}>
                        {user.name}
                      </LocalizedLink>
                      {isBuiltInAdmin(user) ? (
                        <Typography.Text type="secondary">{t('list.builtIn')}</Typography.Text>
                      ) : null}
                    </Flex>
                  ),
                },
                {
                  key: 'role',
                  title: t('list.columns.role'),
                  render: (_, user) => (
                    <StatusTag status={user.role === 'ADMIN' ? 'roleAdmin' : 'roleUser'} />
                  ),
                },
                {
                  key: 'status',
                  title: t('list.columns.status'),
                  render: (_, user) => (
                    <StatusTag status={user.isEnabled ? 'userEnabled' : 'userDisabled'} />
                  ),
                },
                {
                  key: 'created',
                  title: t('list.columns.created'),
                  render: (_, user) => (
                    <time dateTime={user.createdAt}>{formatDate(user.createdAt)}</time>
                  ),
                },
                {
                  key: 'actions',
                  title: t('list.columns.actions'),
                  align: 'right',
                  render: (_, user) => (
                    <LocalizedLink
                      to={buildUserPath(user.id)}
                      aria-label={t('list.viewUser', { name: user.name })}
                    >
                      {t('list.view')}
                    </LocalizedLink>
                  ),
                },
              ]}
            />
            {users.length === 1 && users[0] && isBuiltInAdmin(users[0]) ? (
              <Card>
                <EmptyState
                  icon={<TeamOutlined aria-hidden />}
                  title={t('list.emptyTitle')}
                  description={t('list.emptyDescription')}
                  action={createButton}
                />
              </Card>
            ) : null}
          </Flex>
        </>
      )}
      <NewUserModal isOpen={isCreating} onClose={() => setIsCreating(false)} />
    </>
  );
}

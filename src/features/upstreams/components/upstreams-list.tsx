import {
  CloudServerOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Card, Flex, Skeleton, Table, Tooltip, Typography } from 'antd';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useIsAdmin } from '@/features/auth';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { useSearchQueryParam } from '@/shared/hooks/use-search-query-param';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { ListSearchInput } from '@/shared/ui/list-search-input';
import { MonoText } from '@/shared/ui/mono-text';
import { PageHeader } from '@/shared/ui/page-header';

import { useDeleteUpstreamMutation, useUpstreamsQuery } from '../api/upstream-queries';
import { filterUpstreams, type Upstream } from '../model/upstream';
import { UpstreamFormModal } from './upstream-form-modal';
import styles from './upstreams-list.module.css';

export interface UpstreamsListProps {
  /**
   * 每个后端被哪些站点使用(站点名称)。由页面从站点列表算出;
   * 普通用户只能看到自己的站点,不传
   */
  usage?: ReadonlyMap<string, readonly string[]>;
  /** 一打开就显示登记后端的对话框(只对管理员有效) */
  shouldStartCreating?: boolean;
}

/** 后端列表。管理员可以登记、修改、删除;普通用户只读 */
export function UpstreamsList({ usage, shouldStartCreating = false }: UpstreamsListProps) {
  const { t } = useTranslation(['upstreams', 'common']);
  const { modal, message } = App.useApp();
  const describeError = useApiErrorText();
  const isAdmin = useIsAdmin();
  const upstreamsQuery = useUpstreamsQuery();
  const [query, setQuery] = useSearchQueryParam();
  const deleteUpstream = useDeleteUpstreamMutation();
  const [editing, setEditing] = useState<Upstream | 'new' | null>(
    shouldStartCreating && isAdmin ? 'new' : null,
  );

  const confirmDelete = (upstream: Upstream) => {
    modal.confirm({
      title: t('delete.title', { name: upstream.name }),
      content: t('delete.description'),
      okText: t('delete.confirm'),
      okButtonProps: { danger: true },
      cancelText: t('form.cancel'),
      onOk: () =>
        deleteUpstream
          .mutateAsync(upstream.id)
          .then(() => {
            void message.success(t('delete.done', { name: upstream.name }));
          })
          .catch((error: unknown) => {
            void message.error(describeError(error).message);
          }),
    });
  };

  const registerButton = isAdmin ? (
    <Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => setEditing('new')}>
      {t('form.createTitle')}
    </Button>
  ) : null;
  const upstreams = upstreamsQuery.data ?? [];
  const matches = filterUpstreams(upstreams, query);

  return (
    <>
      <PageHeader
        title={t('list.title')}
        description={
          <Trans t={t} i18nKey="list.description" components={{ code: <Typography.Text code /> }} />
        }
        extra={registerButton}
      />
      {isAdmin ? null : (
        <Alert type="info" showIcon title={t('list.readOnly')} className={styles.alert} />
      )}
      {upstreamsQuery.isPending ? (
        <Card>
          <Skeleton active paragraph={{ rows: 4 }} />
        </Card>
      ) : upstreamsQuery.isError ? (
        <Card>
          <ErrorState
            title={t('list.errorTitle')}
            error={upstreamsQuery.error}
            onRetry={() => void upstreamsQuery.refetch()}
            isRetrying={upstreamsQuery.isFetching}
          />
        </Card>
      ) : upstreams.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CloudServerOutlined aria-hidden />}
            title={t('list.emptyTitle')}
            description={
              isAdmin ? (
                <Trans
                  t={t}
                  i18nKey="list.emptyDescription"
                  components={{ code: <Typography.Text code /> }}
                />
              ) : (
                t('list.emptyDescriptionUser')
              )
            }
            action={registerButton}
          />
        </Card>
      ) : (
        <>
          <ListSearchInput value={query} onChange={setQuery} label={t('list.searchPlaceholder')} />
          <Table<Upstream>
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
            scroll={{ x: 640 }}
            className={styles.table}
            footer={() => (
              <Flex justify="space-between" gap={16} wrap>
                <Typography.Text type="secondary">
                  {matches.length === upstreams.length
                    ? t('list.count', { count: upstreams.length })
                    : t('list.filteredCount', { count: matches.length, total: upstreams.length })}
                </Typography.Text>
                {isAdmin ? (
                  <Typography.Text type="secondary">{t('list.inUseNote')}</Typography.Text>
                ) : null}
              </Flex>
            )}
            columns={[
              {
                key: 'name',
                title: t('list.columns.name'),
                render: (_, upstream) => {
                  const sites = usage?.get(upstream.name);
                  return (
                    <Flex vertical gap={2}>
                      <MonoText>{upstream.name}</MonoText>
                      {sites === undefined ? null : (
                        <Typography.Text type="secondary">
                          {sites.length > 0
                            ? t('list.usedBy', { sites: sites.join(', ') })
                            : t('list.unused')}
                        </Typography.Text>
                      )}
                    </Flex>
                  );
                },
              },
              {
                key: 'targets',
                title: t('list.columns.targets'),
                render: (_, upstream) => (
                  <Flex vertical gap={2}>
                    {upstream.targets.map((target) => (
                      <MonoText key={target}>{target}</MonoText>
                    ))}
                  </Flex>
                ),
              },
              ...(isAdmin
                ? [
                    {
                      key: 'actions',
                      title: t('list.columns.actions'),
                      align: 'right' as const,
                      render: (_: unknown, upstream: Upstream) => {
                        const isInUse = (usage?.get(upstream.name)?.length ?? 0) > 0;
                        return (
                          <Flex justify="flex-end" gap={4}>
                            <Button
                              type="link"
                              size="small"
                              icon={<EditOutlined aria-hidden />}
                              aria-label={t('list.edit', { name: upstream.name })}
                              onClick={() => setEditing(upstream)}
                            >
                              {t('list.editShort')}
                            </Button>
                            <Tooltip title={isInUse ? t('list.inUseNote') : undefined}>
                              <Button
                                type="link"
                                size="small"
                                danger
                                icon={<DeleteOutlined aria-hidden />}
                                disabled={isInUse}
                                aria-label={t('delete.label', { name: upstream.name })}
                                onClick={() => confirmDelete(upstream)}
                              >
                                {t('delete.button')}
                              </Button>
                            </Tooltip>
                          </Flex>
                        );
                      },
                    },
                  ]
                : []),
            ]}
          />
        </>
      )}
      <UpstreamFormModal
        isOpen={editing !== null}
        upstream={editing === 'new' || editing === null ? undefined : editing}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

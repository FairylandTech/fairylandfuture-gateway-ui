import { DeleteOutlined, KeyOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Flex,
  Form,
  Input,
  Modal,
  Skeleton,
  Table,
  Typography,
} from 'antd';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { DateTime } from '@/shared/ui/date-time';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorAlert } from '@/shared/ui/error-alert';
import { ErrorState } from '@/shared/ui/error-state';
import { MonoText } from '@/shared/ui/mono-text';
import { SecretOnceModal } from '@/shared/ui/secret-once-modal';

import {
  useCreateSiteKeyMutation,
  useDeleteSiteKeyMutation,
  useSiteKeysQuery,
} from '../api/site-key-queries';
import { buildSiteKeyExample, MAX_SITE_KEY_NAME_LENGTH, type SiteKey } from '../model/site-key';
import styles from './site-keys-panel.module.css';

export interface SiteKeysPanelProps {
  siteId: number;
  /** 最终需要访问密钥的规则的路径,包括从站点继承的。还没有读到时为 undefined */
  keyRequiredPaths: readonly string[] | undefined;
  /** 读取失败,不知道哪些规则需要密钥 */
  hasPathsError: boolean;
  /** 使用示例里的域名 */
  exampleDomain: string | undefined;
}

interface CreatedKey {
  name: string;
  key: string;
}

/** 站点的访问密钥:列表、创建、删除。完整的密钥只在创建后显示一次 */
export function SiteKeysPanel({
  siteId,
  keyRequiredPaths,
  hasPathsError,
  exampleDomain,
}: SiteKeysPanelProps) {
  const { t } = useTranslation('site-keys');
  const { modal, message } = App.useApp();
  const describeError = useApiErrorText();
  const keysQuery = useSiteKeysQuery(siteId);
  const createKey = useCreateSiteKeyMutation(siteId);
  const deleteKey = useDeleteSiteKeyMutation(siteId);
  const [isCreating, setIsCreating] = useState(false);
  // 关闭对话框后不再保留完整的密钥
  const [createdKey, setCreatedKey] = useState<CreatedKey | null>(null);
  const [form] = Form.useForm<{ name: string }>();

  const handleCreate = ({ name }: { name: string }) => {
    createKey.mutate(name.trim(), {
      onSuccess: (created) => {
        setCreatedKey({ name: created.name, key: created.key });
        createKey.reset();
        setIsCreating(false);
        form.resetFields();
      },
    });
  };

  const confirmDelete = (key: SiteKey) => {
    modal.confirm({
      title: t('delete.title', { name: key.name }),
      content: t('delete.description'),
      okText: t('delete.confirm'),
      okButtonProps: { danger: true },
      cancelText: t('create.cancel'),
      onOk: () =>
        deleteKey
          .mutateAsync(key.id)
          .then(() => {
            void message.success(t('delete.done', { name: key.name }));
          })
          .catch((error: unknown) => {
            void message.error(describeError(error).message);
          }),
    });
  };

  const createButton = (
    <Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => setIsCreating(true)}>
      {t('create.button')}
    </Button>
  );
  const keys = keysQuery.data ?? [];

  return (
    <Flex vertical gap={16}>
      <Alert
        type="info"
        showIcon
        title={
          <Trans
            t={t}
            i18nKey="usage.howTo"
            components={{ strong: <strong />, code: <Typography.Text code /> }}
          />
        }
        description={
          <Flex vertical gap={4}>
            <span>
              {keyRequiredPaths === undefined ? (
                hasPathsError ? (
                  t('usage.unknownRules')
                ) : (
                  t('usage.loadingRules')
                )
              ) : keyRequiredPaths.length > 0 ? (
                <Trans
                  t={t}
                  i18nKey="usage.rules"
                  count={keyRequiredPaths.length}
                  values={{ paths: keyRequiredPaths.join(', ') }}
                  components={{ code: <Typography.Text code /> }}
                />
              ) : (
                t('usage.noRules')
              )}
            </span>
            <span>{t('usage.plaintext')}</span>
          </Flex>
        }
      />
      <Card
        title={t('list.title')}
        extra={keys.length > 0 ? createButton : null}
        styles={{ body: keys.length > 0 ? { padding: 0 } : undefined }}
      >
        {keysQuery.isPending ? (
          <Skeleton active paragraph={{ rows: 3 }} />
        ) : keysQuery.isError ? (
          <ErrorState
            title={t('list.errorTitle')}
            error={keysQuery.error}
            onRetry={() => void keysQuery.refetch()}
            isRetrying={keysQuery.isFetching}
          />
        ) : keys.length === 0 ? (
          <EmptyState
            icon={<KeyOutlined aria-hidden />}
            title={t('list.emptyTitle')}
            description={t('list.emptyDescription')}
            action={createButton}
          />
        ) : (
          <Table<SiteKey>
            size="middle"
            rowKey="id"
            pagination={false}
            dataSource={keys}
            scroll={{ x: 560 }}
            columns={[
              { key: 'name', title: t('list.columns.name'), dataIndex: 'name' },
              {
                key: 'prefix',
                title: t('list.columns.key'),
                render: (_, key) => <MonoText>{`${key.prefix}…`}</MonoText>,
              },
              {
                key: 'created',
                title: t('list.columns.created'),
                render: (_, key) => <DateTime value={key.createdAt} />,
              },
              {
                key: 'actions',
                title: t('list.columns.actions'),
                align: 'right',
                render: (_, key) => (
                  <Button
                    type="link"
                    danger
                    size="small"
                    icon={<DeleteOutlined aria-hidden />}
                    aria-label={t('delete.label', { name: key.name })}
                    onClick={() => confirmDelete(key)}
                  >
                    {t('delete.button')}
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Card>

      <Modal
        open={isCreating}
        title={t('create.title')}
        okText={t('create.submit')}
        cancelText={t('create.cancel')}
        confirmLoading={createKey.isPending}
        onOk={() => form.submit()}
        onCancel={() => {
          setIsCreating(false);
          createKey.reset();
          form.resetFields();
        }}
        destroyOnHidden
      >
        <Form form={form} layout="vertical" onFinish={handleCreate} disabled={createKey.isPending}>
          {createKey.error ? (
            <div className={styles.alert}>
              <ErrorAlert error={createKey.error} title={t('create.failed')} />
            </div>
          ) : null}
          <Form.Item
            name="name"
            label={t('create.name')}
            extra={t('create.nameHelp')}
            rules={[
              { required: true, whitespace: true, message: t('create.nameRequired') },
              { max: MAX_SITE_KEY_NAME_LENGTH, message: t('create.nameTooLong') },
            ]}
          >
            <Input autoComplete="off" maxLength={MAX_SITE_KEY_NAME_LENGTH} />
          </Form.Item>
        </Form>
      </Modal>

      <SecretOnceModal
        secret={createdKey?.key ?? null}
        title={t('once.title', { name: createdKey?.name ?? '' })}
        secretLabel={t('once.label')}
        example={buildSiteKeyExample(createdKey?.key ?? '', exampleDomain, keyRequiredPaths?.[0])}
        onClose={() => setCreatedKey(null)}
      />
    </Flex>
  );
}

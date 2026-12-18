import { KeyOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Card, Skeleton, Typography } from 'antd';
import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { useIsCurrentApiKey } from '@/features/auth';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';
import { PageHeader } from '@/shared/ui/page-header';

import { useMyApiKeysQuery } from '../api/api-key-queries';
import type { CreatedApiKey } from '../model/api-key';
import { ApiKeyOnceModal } from './api-key-once-modal';
import { ApiKeysTable } from './api-keys-table';
import { CreateApiKeyModal } from './create-api-key-modal';
import { useConfirmDeleteApiKey } from './use-confirm-delete-api-key';
import { useCurrentKeyExpiry } from './use-current-key-expiry';

/** 我的 API Key:列表、创建、删除。完整的密钥只在创建后显示一次 */
export interface MyApiKeysProps {
  /** 一打开就显示创建的对话框 */
  shouldStartCreating?: boolean;
}

export function MyApiKeys({ shouldStartCreating = false }: MyApiKeysProps) {
  const { t } = useTranslation('api-keys');
  const keysQuery = useMyApiKeysQuery();
  const isCurrentKey = useIsCurrentApiKey();
  const expiryLimit = useCurrentKeyExpiry();
  const confirmDelete = useConfirmDeleteApiKey();
  const [isCreating, setIsCreating] = useState(shouldStartCreating);
  // 关闭对话框后不再保留完整的密钥
  const [created, setCreated] = useState<CreatedApiKey | null>(null);

  const createButton = (
    <Button type="primary" icon={<PlusOutlined aria-hidden />} onClick={() => setIsCreating(true)}>
      {t('create.button')}
    </Button>
  );

  return (
    <>
      <PageHeader
        title={t('page.title')}
        description={
          <Trans t={t} i18nKey="page.description" components={{ code: <Typography.Text code /> }} />
        }
        extra={createButton}
      />
      {keysQuery.isPending ? (
        <Card>
          <Skeleton active paragraph={{ rows: 4 }} />
        </Card>
      ) : keysQuery.isError ? (
        <Card>
          <ErrorState
            title={t('page.errorTitle')}
            error={keysQuery.error}
            onRetry={() => void keysQuery.refetch()}
            isRetrying={keysQuery.isFetching}
          />
        </Card>
      ) : (
        <ApiKeysTable
          keys={keysQuery.data}
          isCurrentKey={isCurrentKey}
          onDelete={confirmDelete}
          isBordered
          emptyState={
            <EmptyState
              icon={<KeyOutlined aria-hidden />}
              title={t('page.emptyTitle')}
              description={
                <Trans
                  t={t}
                  i18nKey="page.emptyDescription"
                  components={{ code: <Typography.Text code /> }}
                />
              }
              action={createButton}
            />
          }
        />
      )}
      <CreateApiKeyModal
        target="me"
        isOpen={isCreating}
        expiryLimit={expiryLimit}
        onClose={() => setIsCreating(false)}
        onCreated={(key) => {
          setIsCreating(false);
          setCreated(key);
        }}
      />
      <ApiKeyOnceModal created={created} onClose={() => setCreated(null)} />
    </>
  );
}

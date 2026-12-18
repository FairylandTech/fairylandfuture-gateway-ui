import { KeyOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Card, Skeleton } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useIsCurrentApiKey } from '@/features/auth';
import { EmptyState } from '@/shared/ui/empty-state';
import { ErrorState } from '@/shared/ui/error-state';

import { useUserApiKeysQuery } from '../api/api-key-queries';
import type { CreatedApiKey } from '../model/api-key';
import { ApiKeyOnceModal } from './api-key-once-modal';
import { ApiKeysTable } from './api-keys-table';
import { CreateApiKeyModal } from './create-api-key-modal';
import { useConfirmDeleteApiKey } from './use-confirm-delete-api-key';
import { useCurrentKeyExpiry } from './use-current-key-expiry';

export interface UserApiKeysCardProps {
  userId: number;
  userName: string;
  /** 刚新建的用户还没有密钥,进入详情后直接打开创建的对话框 */
  shouldStartCreating?: boolean;
}

/** 用户详情里的 API Key:列表、为这个用户创建、删除(管理员) */
export function UserApiKeysCard({
  userId,
  userName,
  shouldStartCreating = false,
}: UserApiKeysCardProps) {
  const { t } = useTranslation('api-keys');
  const keysQuery = useUserApiKeysQuery(userId);
  const isCurrentKey = useIsCurrentApiKey();
  const expiryLimit = useCurrentKeyExpiry();
  const confirmDelete = useConfirmDeleteApiKey();
  const [isCreating, setIsCreating] = useState(shouldStartCreating);
  const [created, setCreated] = useState<CreatedApiKey | null>(null);

  const createButton = (
    <Button icon={<PlusOutlined aria-hidden />} onClick={() => setIsCreating(true)}>
      {t('user.create', { name: userName })}
    </Button>
  );
  const keys = keysQuery.data ?? [];

  return (
    <Card
      title={t('user.title', { name: userName })}
      extra={createButton}
      styles={{ body: keys.length > 0 ? { padding: 0 } : undefined }}
    >
      {keysQuery.isPending ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : keysQuery.isError ? (
        <ErrorState
          error={keysQuery.error}
          onRetry={() => void keysQuery.refetch()}
          isRetrying={keysQuery.isFetching}
        />
      ) : keys.length === 0 ? (
        <EmptyState
          icon={<KeyOutlined aria-hidden />}
          title={t('user.emptyTitle')}
          description={t('user.emptyDescription')}
        />
      ) : (
        <ApiKeysTable
          keys={keys}
          isCurrentKey={isCurrentKey}
          onDelete={confirmDelete}
          emptyState={null}
        />
      )}
      <CreateApiKeyModal
        target={userId}
        userName={userName}
        isOpen={isCreating}
        expiryLimit={expiryLimit}
        onClose={() => setIsCreating(false)}
        onCreated={(key) => {
          setIsCreating(false);
          setCreated(key);
        }}
      />
      <ApiKeyOnceModal created={created} onClose={() => setCreated(null)} />
    </Card>
  );
}

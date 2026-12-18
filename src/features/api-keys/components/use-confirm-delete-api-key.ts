import { App } from 'antd';
import { useTranslation } from 'react-i18next';

import { useIsCurrentApiKey, useSignOut } from '@/features/auth';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';

import { useDeleteApiKeyMutation } from '../api/api-key-queries';
import type { ApiKey } from '../model/api-key';

/**
 * 删除 API Key 前确认。删除当前登录用的密钥会退出登录,确认时说明。
 */
export function useConfirmDeleteApiKey(): (key: ApiKey) => void {
  const { t } = useTranslation('api-keys');
  const { modal, message } = App.useApp();
  const describeError = useApiErrorText();
  const isCurrentKey = useIsCurrentApiKey();
  const signOut = useSignOut();
  const deleteKey = useDeleteApiKeyMutation();
  return (key: ApiKey) => {
    const isCurrent = isCurrentKey(key.prefix);
    modal.confirm({
      title: t('delete.title', { name: key.name }),
      content: isCurrent ? t('delete.currentDescription') : t('delete.description'),
      okText: t('delete.confirm'),
      okButtonProps: { danger: true },
      cancelText: t('create.cancel'),
      onOk: () =>
        deleteKey
          .mutateAsync(key.id)
          .then(() => {
            void message.success(t('delete.done', { name: key.name }));
            if (isCurrent) {
              signOut();
            }
          })
          .catch((error: unknown) => {
            void message.error(describeError(error).message);
          }),
    });
  };
}

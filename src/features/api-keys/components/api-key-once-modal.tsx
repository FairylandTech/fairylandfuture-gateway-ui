import { useTranslation } from 'react-i18next';

import { SecretOnceModal } from '@/shared/ui/secret-once-modal';

import { buildApiKeyExample, type CreatedApiKey } from '../model/api-key';

export interface ApiKeyOnceModalProps {
  /** 刚创建的密钥。为 null 时对话框关闭 */
  created: Pick<CreatedApiKey, 'name' | 'key'> | null;
  onClose: () => void;
}

/** 刚创建的 API Key,完整的密钥只显示这一次 */
export function ApiKeyOnceModal({ created, onClose }: ApiKeyOnceModalProps) {
  const { t } = useTranslation('api-keys');
  return (
    <SecretOnceModal
      secret={created?.key ?? null}
      title={t('once.title', { name: created?.name ?? '' })}
      secretLabel={t('once.label')}
      example={buildApiKeyExample(created?.key ?? '', window.location.origin)}
      onClose={onClose}
    />
  );
}

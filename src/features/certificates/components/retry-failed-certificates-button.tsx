import { ReloadOutlined } from '@ant-design/icons';
import { App, Button } from 'antd';
import { useTranslation } from 'react-i18next';

import { hasErrorCode } from '@/shared/api/api-error';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';

import { useRetryFailedCertificatesMutation } from '../api/certificate-queries';
import { RETRY_COOLDOWN_MS } from '../model/certificate';
import { useRetryCooldowns } from './retry-cooldowns';

export interface RetryFailedCertificatesButtonProps {
  siteId: number;
  /** 有失败原因的证书数量 */
  count: number;
  /** 这些域名的冷却时间一起更新 */
  domains: readonly string[];
}

/** 重试站点全部失败的证书 */
export function RetryFailedCertificatesButton({
  siteId,
  count,
  domains,
}: RetryFailedCertificatesButtonProps) {
  const { t } = useTranslation('certificates');
  const { message } = App.useApp();
  const describeError = useApiErrorText();
  const retry = useRetryFailedCertificatesMutation(siteId);
  const setRetryAt = useRetryCooldowns((state) => state.setRetryAt);
  if (count === 0) {
    return null;
  }
  const handleClick = () => {
    retry.mutate(undefined, {
      onSuccess: () => {
        setRetryAt(siteId, domains, Date.now() + RETRY_COOLDOWN_MS);
        void message.success(t('retry.queuedAll', { count }));
      },
      onError: (error) => {
        if (hasErrorCode(error, 'RETRY_COOLDOWN') || hasErrorCode(error, 'NO_FAILED_CERTIFICATE')) {
          void message.warning(describeError(error).message);
          return;
        }
        void message.error(describeError(error).message);
      },
    });
  };
  return (
    <Button icon={<ReloadOutlined aria-hidden />} loading={retry.isPending} onClick={handleClick}>
      {t('retry.all', { count })}
    </Button>
  );
}

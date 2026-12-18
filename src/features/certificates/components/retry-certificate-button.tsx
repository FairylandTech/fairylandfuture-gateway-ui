import { App, Button, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';

import { hasErrorCode } from '@/shared/api/api-error';
import { useApiErrorText } from '@/shared/hooks/use-api-error-text';
import { useNow } from '@/shared/hooks/use-now';
import { formatTime } from '@/shared/lib/format';

import { useRetryCertificateMutation } from '../api/certificate-queries';
import {
  canRetryCertificate,
  getCertificateStatus,
  RETRY_COOLDOWN_MS,
  type Certificate,
} from '../model/certificate';
import { cooldownKey, useRetryCooldowns } from './retry-cooldowns';

export interface RetryCertificateButtonProps {
  siteId: number;
  certificate: Certificate | undefined;
  /** 重试已经提交以后 */
  onRetried?: () => void;
}

/** 立即重试一个域名的证书。冷却期间不可用,并显示可以重试的时间 */
export function RetryCertificateButton({
  siteId,
  certificate,
  onRetried,
}: RetryCertificateButtonProps) {
  const { t } = useTranslation('certificates');
  const { message } = App.useApp();
  const describeError = useApiErrorText();
  const now = useNow();
  const retry = useRetryCertificateMutation(siteId);
  const domain = certificate?.domain ?? '';
  const retryAt = useRetryCooldowns((state) => state.retryAt[cooldownKey(siteId, domain)]);
  const setRetryAt = useRetryCooldowns((state) => state.setRetryAt);

  if (!certificate || !canRetryCertificate(certificate)) {
    return null;
  }
  const isCoolingDown = retryAt !== undefined && retryAt > now;

  const handleRetry = () => {
    retry.mutate(domain, {
      onSuccess: () => {
        void message.success(t('retry.queued', { domain }));
        onRetried?.();
        // 等待域名解析的不受冷却限制
        if (getCertificateStatus(certificate) !== 'dnsNotReady') {
          setRetryAt(siteId, [domain], Date.now() + RETRY_COOLDOWN_MS);
        }
      },
      onError: (error) => {
        if (hasErrorCode(error, 'RETRY_COOLDOWN')) {
          const retryAtText = error.details?.retryAt;
          const until = typeof retryAtText === 'string' ? Date.parse(retryAtText) : Number.NaN;
          if (!Number.isNaN(until)) {
            setRetryAt(siteId, [domain], until);
          }
          void message.warning(describeError(error).message);
          return;
        }
        void message.error(describeError(error).message);
      },
    });
  };

  if (isCoolingDown) {
    return (
      <Tooltip title={t('retry.cooldown')}>
        <Button size="small" type="link" disabled>
          {t('retry.retryAt', { time: formatTime(retryAt) })}
        </Button>
      </Tooltip>
    );
  }
  return (
    <Button size="small" type="link" loading={retry.isPending} onClick={handleRetry}>
      {t('retry.action')}
    </Button>
  );
}

import type { StatusTagName } from '@/shared/ui/status-tag-presets';

import type { CertificateStatus } from '../model/certificate';

/** 证书状态对应的状态标签。文案在 status 命名空间里,key 与标签同名 */
export const CERTIFICATE_STATUS_TAGS: Record<CertificateStatus, StatusTagName> = {
  active: 'certificateActive',
  renewalFailed: 'certificateRenewalFailed',
  pending: 'certificatePending',
  dnsNotReady: 'certificateDnsNotReady',
  failed: 'certificateFailed',
  expired: 'certificateExpired',
};

import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export {
  CERTIFICATE_QUERY_KEYS,
  useAttentionCertificatesInfiniteQuery,
  useRetryCertificateMutation,
  useRetryFailedCertificatesMutation,
  useSiteCertificatesQuery,
} from './api/certificate-queries';
export { CertificateStatusTag } from './components/certificate-status-tag';
export { CERTIFICATE_STATUS_TAGS } from './components/certificate-status-tags';
export { RetryCertificateButton } from './components/retry-certificate-button';
export { RetryFailedCertificatesButton } from './components/retry-failed-certificates-button';
export {
  canRetryCertificate,
  CERTIFICATE_STATUSES,
  countCertificates,
  getCertificateStatus,
  getStatusSeverity,
  indexCertificates,
  isAttentionStatus,
  sortBySeverity,
  type Certificate,
  type CertificateCounts,
  type CertificateState,
  type CertificateStatus,
  type SiteCertificate,
} from './model/certificate';

export const CERTIFICATES_LOCALES = { en, 'zh-CN': zhCN };

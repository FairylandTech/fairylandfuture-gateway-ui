import { StatusTag } from '@/shared/ui/status-tag';

import type { CertificateStatus } from '../model/certificate';
import { CERTIFICATE_STATUS_TAGS } from './certificate-status-tags';

export interface CertificateStatusTagProps {
  status: CertificateStatus;
}

export function CertificateStatusTag({ status }: CertificateStatusTagProps) {
  return <StatusTag status={CERTIFICATE_STATUS_TAGS[status]} />;
}

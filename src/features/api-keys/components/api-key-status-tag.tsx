import { StatusTag } from '@/shared/ui/status-tag';

import type { ApiKeyStatus } from '../model/api-key';

export interface ApiKeyStatusTagProps {
  status: ApiKeyStatus;
}

export function ApiKeyStatusTag({ status }: ApiKeyStatusTagProps) {
  switch (status.kind) {
    case 'expired':
      return <StatusTag status="apiKeyExpired" />;
    case 'expiringSoon':
      return <StatusTag status="apiKeyExpiringSoon" count={status.days} />;
    case 'neverUsed':
      return <StatusTag status="apiKeyNeverUsed" />;
    case 'active':
      return <StatusTag status="apiKeyActive" />;
  }
}

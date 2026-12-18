import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { AdminCertificate, SystemStatus } from '../model/system-status';

function toCertificate(response: ApiSchemas['CertificateResponse']): AdminCertificate {
  return {
    domain: requireField(response.domain, 'domain'),
    state: requireField(response.state, 'state'),
    expiresAt: response.expiresAt ?? null,
    nextAttemptAt: response.nextAttemptAt ?? null,
    lastError: response.lastError ?? null,
  };
}

function toSystemStatus(response: ApiSchemas['SystemStatusResponse']): SystemStatus {
  const acme = requireField(response.acme, 'acme');
  const admin = response.adminDomain;
  return {
    isKongReachable: requireField(response.kongReachable, 'kongReachable'),
    isInSync: requireField(response.inSync, 'inSync'),
    acme: {
      isEnabled: requireField(acme.enabled, 'acme.enabled'),
      directory: acme.directory ?? '',
    },
    adminDomain: admin
      ? {
          domain: requireField(admin.domain, 'adminDomain.domain'),
          allow: admin.allow ?? [],
          certificate: admin.certificate ? toCertificate(admin.certificate) : null,
        }
      : null,
  };
}

export async function getSystemStatus(signal?: AbortSignal): Promise<SystemStatus> {
  const response = await apiRequest<ApiSchemas['SystemStatusResponse']>('/system/status', {
    signal,
  });
  return toSystemStatus(response);
}

/** 立即重试管理域名的证书。15 分钟内尝试过时返回 RETRY_COOLDOWN */
export async function retryAdminCertificate(): Promise<AdminCertificate> {
  return toCertificate(
    await apiRequest<ApiSchemas['CertificateResponse']>('/system/certificate/retry', {
      method: 'POST',
    }),
  );
}

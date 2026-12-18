import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { Certificate, SiteCertificate } from '../model/certificate';

export function toCertificate(response: ApiSchemas['CertificateResponse']): Certificate {
  return {
    domain: requireField(response.domain, 'domain'),
    state: requireField(response.state, 'state'),
    expiresAt: response.expiresAt ?? null,
    nextAttemptAt: response.nextAttemptAt ?? null,
    lastError: response.lastError ?? null,
  };
}

function sitePath(siteId: number): string {
  return `/sites/${String(siteId)}/certificates`;
}

/** 站点每个域名的证书 */
export async function listSiteCertificates(
  siteId: number,
  signal?: AbortSignal,
): Promise<Certificate[]> {
  const response = await apiRequest<ApiSchemas['CertificateResponse'][]>(sitePath(siteId), {
    signal,
  });
  return response.map(toCertificate);
}

/** 立即重试一个域名的证书。15 分钟内重试过时返回 RETRY_COOLDOWN */
export async function retryCertificate(siteId: number, domain: string): Promise<Certificate> {
  const response = await apiRequest<ApiSchemas['CertificateResponse']>(
    `${sitePath(siteId)}/${encodeURIComponent(domain)}/retry`,
    { method: 'POST' },
  );
  return toCertificate(response);
}

/** 重试站点全部失败的证书,跳过还在冷却的域名 */
export async function retryFailedCertificates(siteId: number): Promise<Certificate[]> {
  const response = await apiRequest<ApiSchemas['CertificateResponse'][]>(
    `${sitePath(siteId)}/retry`,
    {
      method: 'POST',
    },
  );
  return response.map(toCertificate);
}

function toSiteCertificate(response: ApiSchemas['SiteCertificateResponse']): SiteCertificate {
  return {
    id: requireField(response.id, 'id'),
    siteId: requireField(response.siteId, 'siteId'),
    siteName: requireField(response.siteName, 'siteName'),
    owner: response.owner ?? '',
    domain: requireField(response.domain, 'domain'),
    state: requireField(response.state, 'state'),
    expiresAt: response.expiresAt ?? null,
    nextAttemptAt: response.nextAttemptAt ?? null,
    lastError: response.lastError ?? null,
  };
}

/**
 * 跨站点的证书,新绑定的在前。管理员得到全部站点的,普通用户得到自己站点的,都不含管理域名。
 * 用 limit 和 before 向前翻页,没有总数。
 */
export async function listCertificates(options: {
  isAttentionOnly?: boolean;
  limit: number;
  before?: number;
  signal?: AbortSignal;
}): Promise<SiteCertificate[]> {
  const response = await apiRequest<ApiSchemas['SiteCertificateResponse'][]>('/certificates', {
    query: {
      attention: options.isAttentionOnly === true ? true : undefined,
      limit: options.limit,
      before: options.before,
    },
    signal: options.signal,
  });
  return response.map(toSiteCertificate);
}

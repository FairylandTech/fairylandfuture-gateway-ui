import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { CreatedSiteKey, SiteKey } from '../model/site-key';

function keysPath(siteId: number): string {
  return `/sites/${String(siteId)}/keys`;
}

function toSiteKey(response: ApiSchemas['SiteKeyResponse']): SiteKey {
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    prefix: requireField(response.prefix, 'prefix'),
    createdAt: requireField(response.createdAt, 'createdAt'),
  };
}

export async function listSiteKeys(siteId: number, signal?: AbortSignal): Promise<SiteKey[]> {
  const response = await apiRequest<ApiSchemas['SiteKeyResponse'][]>(keysPath(siteId), { signal });
  return response.map(toSiteKey);
}

/** 完整的密钥只在这里返回一次 */
export async function createSiteKey(siteId: number, name: string): Promise<CreatedSiteKey> {
  const response = await apiRequest<ApiSchemas['CreatedSiteKeyResponse']>(keysPath(siteId), {
    method: 'POST',
    body: { name } satisfies ApiSchemas['SiteKeyRequest'],
  });
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    key: requireField(response.key, 'key'),
  };
}

export async function deleteSiteKey(siteId: number, keyId: number): Promise<void> {
  await apiRequest<undefined>(`${keysPath(siteId)}/${String(keyId)}`, { method: 'DELETE' });
}

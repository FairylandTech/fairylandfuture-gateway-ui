import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { ApiKey, ApiKeyInput, CreatedApiKey } from '../model/api-key';

function toApiKey(response: ApiSchemas['ApiKeyResponse']): ApiKey {
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    prefix: requireField(response.prefix, 'prefix'),
    createdAt: requireField(response.createdAt, 'createdAt'),
    expiresAt: response.expiresAt ?? null,
    lastUsedAt: response.lastUsedAt ?? null,
  };
}

function toCreatedApiKey(response: ApiSchemas['CreatedApiKeyResponse']): CreatedApiKey {
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    key: requireField(response.key, 'key'),
    expiresAt: response.expiresAt ?? null,
  };
}

function toRequest(input: ApiKeyInput): ApiSchemas['ApiKeyRequest'] {
  return input.expiresAt === null
    ? { name: input.name }
    : { name: input.name, expiresAt: input.expiresAt };
}

/** 自己的 API Key */
export async function listMyApiKeys(signal?: AbortSignal): Promise<ApiKey[]> {
  const response = await apiRequest<ApiSchemas['ApiKeyResponse'][]>('/api-keys', { signal });
  return response.map(toApiKey);
}

/** 为自己创建。完整的密钥只在这里返回一次 */
export async function createMyApiKey(input: ApiKeyInput): Promise<CreatedApiKey> {
  return toCreatedApiKey(
    await apiRequest<ApiSchemas['CreatedApiKeyResponse']>('/api-keys', {
      method: 'POST',
      body: toRequest(input),
    }),
  );
}

/** 删除 API Key,立即失效。管理员可以删除任何人的 */
export async function deleteApiKey(keyId: number): Promise<void> {
  await apiRequest<undefined>(`/api-keys/${String(keyId)}`, { method: 'DELETE' });
}

/** 用户的 API Key(管理员) */
export async function listUserApiKeys(userId: number, signal?: AbortSignal): Promise<ApiKey[]> {
  const response = await apiRequest<ApiSchemas['ApiKeyResponse'][]>(
    `/users/${String(userId)}/api-keys`,
    { signal },
  );
  return response.map(toApiKey);
}

/** 为用户创建(管理员) */
export async function createUserApiKey(userId: number, input: ApiKeyInput): Promise<CreatedApiKey> {
  return toCreatedApiKey(
    await apiRequest<ApiSchemas['CreatedApiKeyResponse']>(`/users/${String(userId)}/api-keys`, {
      method: 'POST',
      body: toRequest(input),
    }),
  );
}

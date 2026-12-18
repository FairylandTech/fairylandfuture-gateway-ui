import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { User } from '../model/user';

function toUser(response: ApiSchemas['UserResponse']): User {
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    role: requireField(response.role, 'role'),
    isEnabled: requireField(response.enabled, 'enabled'),
    createdAt: requireField(response.createdAt, 'createdAt'),
  };
}

/** 全部用户(管理员) */
export async function listUsers(signal?: AbortSignal): Promise<User[]> {
  const response = await apiRequest<ApiSchemas['UserResponse'][]>('/users', { signal });
  return response.map(toUser);
}

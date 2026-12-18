import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import type { User, UserInput, UserRole } from '../model/user';

function toUser(response: ApiSchemas['UserResponse']): User {
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    role: requireField(response.role, 'role'),
    isEnabled: requireField(response.enabled, 'enabled'),
    createdAt: requireField(response.createdAt, 'createdAt'),
  };
}

function userPath(userId: number): string {
  return `/users/${String(userId)}`;
}

/** 全部用户(管理员) */
export async function listUsers(signal?: AbortSignal): Promise<User[]> {
  const response = await apiRequest<ApiSchemas['UserResponse'][]>('/users', { signal });
  return response.map(toUser);
}

export async function getUser(userId: number, signal?: AbortSignal): Promise<User> {
  return toUser(await apiRequest<ApiSchemas['UserResponse']>(userPath(userId), { signal }));
}

/** 新用户没有密钥,需要再为他创建 API Key */
export async function createUser(input: UserInput): Promise<User> {
  return toUser(
    await apiRequest<ApiSchemas['UserResponse']>('/users', {
      method: 'POST',
      body: input satisfies ApiSchemas['CreateUserRequest'],
    }),
  );
}

/** 修改角色,或停用、启用。停用后全部密钥立即失效,站点继续运行 */
export async function updateUser(
  userId: number,
  change: { role: UserRole; isEnabled: boolean },
): Promise<User> {
  return toUser(
    await apiRequest<ApiSchemas['UserResponse']>(userPath(userId), {
      method: 'PUT',
      body: {
        role: change.role,
        enabled: change.isEnabled,
      } satisfies ApiSchemas['UpdateUserRequest'],
    }),
  );
}

/** 名下还有站点时不能删除 */
export async function deleteUser(userId: number): Promise<void> {
  await apiRequest<undefined>(userPath(userId), { method: 'DELETE' });
}

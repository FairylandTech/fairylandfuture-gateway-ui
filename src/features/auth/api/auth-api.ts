import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';
import { requireField } from '@/shared/api/response-fields';

import { isUserRole, type CurrentUser } from '../model/session';

function toCurrentUser(response: ApiSchemas['MeResponse']): CurrentUser {
  const role = requireField(response.role, 'role');
  return {
    id: requireField(response.id, 'id'),
    name: requireField(response.name, 'name'),
    role: isUserRole(role) ? role : 'USER',
  };
}

export interface GetMeOptions {
  /** 验证还没有保存的密钥。不传时使用会话里的密钥 */
  apiKey?: string;
  signal?: AbortSignal;
}

/** 当前用户。也用来验证密钥 */
export async function getMe(options: GetMeOptions = {}): Promise<CurrentUser> {
  const response = await apiRequest<ApiSchemas['MeResponse']>('/me', options);
  return toCurrentUser(response);
}

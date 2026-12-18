export type UserRole = 'ADMIN' | 'USER';

export interface CurrentUser {
  id: number;
  name: string;
  role: UserRole;
}

/** 不勾选“记住我”时只在当前标签页有效,勾选后保存在这台设备上 */
export type SessionPersistence = 'tab' | 'device';

export interface StoredSession {
  apiKey: string;
  user: CurrentUser;
}

/** 密钥的最大长度。只用于拒绝明显不是密钥的输入,后端负责真正的校验 */
export const API_KEY_MAX_LENGTH = 512;

/** 提交前去掉首尾空格 */
export function normalizeApiKey(input: string): string {
  return input.trim();
}

/** 只接受可见的 ASCII 字符 */
export function isValidApiKeyFormat(apiKey: string): boolean {
  return apiKey.length > 0 && apiKey.length <= API_KEY_MAX_LENGTH && /^[\x21-\x7e]+$/.test(apiKey);
}

export function isAdmin(user: CurrentUser | null | undefined): boolean {
  return user?.role === 'ADMIN';
}

export function isUserRole(value: unknown): value is UserRole {
  return value === 'ADMIN' || value === 'USER';
}

export function isCurrentUser(value: unknown): value is CurrentUser {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.name === 'string' &&
    isUserRole(candidate.role)
  );
}

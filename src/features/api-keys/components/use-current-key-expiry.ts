import { useIsCurrentApiKey } from '@/features/auth';

import { useMyApiKeysQuery } from '../api/api-key-queries';

/**
 * 当前登录用的密钥的过期时间。新密钥不能晚于它。
 * 返回 undefined 表示还不知道;内置管理员的密钥不在列表里,不过期,返回 null。
 */
export function useCurrentKeyExpiry(): string | null | undefined {
  const isCurrentKey = useIsCurrentApiKey();
  const myKeysQuery = useMyApiKeysQuery();
  if (!myKeysQuery.data) {
    return undefined;
  }
  return myKeysQuery.data.find((key) => isCurrentKey(key.prefix))?.expiresAt ?? null;
}

export interface ApiKey {
  id: number;
  name: string;
  /** 密钥的开头几位,只用来辨认 */
  prefix: string;
  createdAt: string;
  /** 不过期时为 null */
  expiresAt: string | null;
  /** 没有使用过时为 null。后端每分钟最多更新一次 */
  lastUsedAt: string | null;
}

/** 刚创建的 API Key。key 是完整的密钥,只在创建时返回这一次,不要保存 */
export interface CreatedApiKey {
  id: number;
  name: string;
  key: string;
  expiresAt: string | null;
}

export interface ApiKeyInput {
  name: string;
  /** ISO 8601,不传时不过期 */
  expiresAt: string | null;
}

export const MAX_API_KEY_NAME_LENGTH = 100;
/** 剩余多少天以内算“即将过期” */
export const EXPIRING_SOON_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export type ApiKeyStatus =
  | { kind: 'expired' }
  | { kind: 'expiringSoon'; days: number }
  | { kind: 'neverUsed' }
  | { kind: 'active' };

/** 状态的优先级:已过期 > 即将过期 > 从未使用 > 有效 */
export function getApiKeyStatus(
  key: Pick<ApiKey, 'expiresAt' | 'lastUsedAt'>,
  now: number,
): ApiKeyStatus {
  if (key.expiresAt !== null) {
    const remaining = Date.parse(key.expiresAt) - now;
    if (remaining <= 0) {
      return { kind: 'expired' };
    }
    const days = Math.ceil(remaining / DAY_MS);
    if (days <= EXPIRING_SOON_DAYS) {
      return { kind: 'expiringSoon', days };
    }
  }
  if (key.lastUsedAt === null) {
    return { kind: 'neverUsed' };
  }
  return { kind: 'active' };
}

/** 创建时可选的过期时间 */
export type ExpiryChoice = '30d' | '90d' | '1y' | 'custom' | 'never';

export const EXPIRY_CHOICES: readonly ExpiryChoice[] = ['30d', '90d', '1y', 'custom', 'never'];

const CHOICE_DAYS: Record<'30d' | '90d' | '1y', number> = { '30d': 30, '90d': 90, '1y': 365 };

/** 选择对应的过期时间。'never' 返回 null;'custom' 用填写的日期,没有填写时返回 undefined */
export function resolveExpiry(
  choice: ExpiryChoice,
  customDate: Date | null,
  now: number,
): Date | null | undefined {
  if (choice === 'never') {
    return null;
  }
  if (choice === 'custom') {
    return customDate ?? undefined;
  }
  return new Date(now + CHOICE_DAYS[choice] * DAY_MS);
}

/**
 * 新密钥的过期时间必须晚于现在,并且不能晚于当前使用的密钥(否则临时密钥泄露后可以换成长期的)。
 * limit 为 null 表示当前密钥不过期,不限制。
 */
export function isExpiryAllowed(expiresAt: Date | null, limit: Date | null, now: number): boolean {
  if (expiresAt !== null && expiresAt.getTime() <= now) {
    return false;
  }
  if (limit === null) {
    return true;
  }
  return expiresAt !== null && expiresAt.getTime() <= limit.getTime();
}

/** API Key 的使用示例 */
export function buildApiKeyExample(key: string, origin: string): string {
  return `curl -H "Authorization: Bearer ${key}" \\\n  ${origin}/api/v1/me`;
}

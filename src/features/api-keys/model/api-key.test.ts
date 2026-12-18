import { describe, expect, it } from 'vitest';

import { buildApiKeyExample, getApiKeyStatus, isExpiryAllowed, resolveExpiry } from './api-key';

const NOW = Date.parse('2026-12-18T00:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

describe('getApiKeyStatus', () => {
  it('已过期 > 7 天内过期 > 从未使用 > 有效', () => {
    expect(getApiKeyStatus({ expiresAt: '2026-12-01T00:00:00Z', lastUsedAt: null }, NOW)).toEqual({
      kind: 'expired',
    });
    expect(
      getApiKeyStatus(
        { expiresAt: '2026-12-25T00:00:00Z', lastUsedAt: '2026-12-17T00:00:00Z' },
        NOW,
      ),
    ).toEqual({
      kind: 'expiringSoon',
      days: 7,
    });
    expect(
      getApiKeyStatus(
        { expiresAt: '2026-12-26T00:00:00Z', lastUsedAt: '2026-12-17T00:00:00Z' },
        NOW,
      ),
    ).toEqual({
      kind: 'active',
    });
    expect(getApiKeyStatus({ expiresAt: null, lastUsedAt: null }, NOW)).toEqual({
      kind: 'neverUsed',
    });
    expect(getApiKeyStatus({ expiresAt: '2026-12-19T00:00:00Z', lastUsedAt: null }, NOW)).toEqual({
      kind: 'expiringSoon',
      days: 1,
    });
  });
});

describe('过期时间', () => {
  it('按选择计算', () => {
    expect(resolveExpiry('30d', null, NOW)?.getTime()).toBe(NOW + 30 * DAY);
    expect(resolveExpiry('1y', null, NOW)?.getTime()).toBe(NOW + 365 * DAY);
    expect(resolveExpiry('never', null, NOW)).toBeNull();
    expect(resolveExpiry('custom', null, NOW)).toBeUndefined();
  });

  it('必须晚于现在,并且不能晚于当前使用的密钥', () => {
    const limit = new Date(NOW + 60 * DAY);
    expect(isExpiryAllowed(new Date(NOW - 1), null, NOW)).toBe(false);
    expect(isExpiryAllowed(null, null, NOW)).toBe(true);
    expect(isExpiryAllowed(new Date(NOW + 30 * DAY), limit, NOW)).toBe(true);
    expect(isExpiryAllowed(new Date(NOW + 90 * DAY), limit, NOW)).toBe(false);
    expect(isExpiryAllowed(null, limit, NOW)).toBe(false);
  });
});

describe('buildApiKeyExample', () => {
  it('用 Authorization 请求头调用 /api/v1/me', () => {
    expect(buildApiKeyExample('gwk_x', 'https://gw.example.com')).toBe(
      'curl -H "Authorization: Bearer gwk_x" \\\n  https://gw.example.com/api/v1/me',
    );
  });
});

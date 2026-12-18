import { describe, expect, it } from 'vitest';

import {
  formatBytes,
  formatDate,
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  formatTimeWithSeconds,
  isSameDay,
} from './format';

describe('formatDateTime', () => {
  it('两种语言都用 ISO 的写法,按本地时区', () => {
    const date = new Date(2026, 11, 18, 9, 5, 30);
    expect(formatDateTime(date)).toBe('2026-12-18 09:05');
    expect(formatDate(date)).toBe('2026-12-18');
  });

  it('无法识别的时间返回空字符串', () => {
    expect(formatDateTime('not a date')).toBe('');
  });

  it('只显示时间;按本地时区判断是不是同一天', () => {
    const date = new Date(2026, 11, 18, 9, 5, 30);
    expect(formatTimeWithSeconds(date)).toBe('09:05:30');
    expect(isSameDay(date, new Date(2026, 11, 18, 23, 59))).toBe(true);
    expect(isSameDay(date, new Date(2026, 11, 19, 0, 0))).toBe(false);
    expect(isSameDay('not a date', date)).toBe(false);
  });
});

describe('formatRelativeTime', () => {
  const now = new Date('2026-12-18T12:00:00Z');

  it('按语言格式化', () => {
    expect(formatRelativeTime('2026-12-18T11:57:00Z', 'en', now)).toBe('3 minutes ago');
    expect(formatRelativeTime('2026-12-20T12:00:00Z', 'en', now)).toBe('in 2 days');
    expect(formatRelativeTime('2026-12-18T11:57:00Z', 'zh-CN', now)).toBe('3分钟前');
  });
});

describe('formatBytes', () => {
  it.each([
    [0, '0 B'],
    [1023, '1,023 B'],
    [1536, '1.5 KB'],
    [200 * 1024 * 1024, '200 MB'],
    [1024 ** 3, '1 GB'],
  ])('%d → %s', (bytes, expected) => {
    expect(formatBytes(bytes, 'en')).toBe(expected);
  });
});

describe('formatNumber', () => {
  it('按语言分组', () => {
    expect(formatNumber(16000, 'en')).toBe('16,000');
    expect(formatNumber(16000, 'zh-CN')).toBe('16,000');
  });
});

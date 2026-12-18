import { describe, expect, it } from 'vitest';

import { isSafeRedirectPath } from './redirect';

describe('isSafeRedirectPath', () => {
  it.each(['/', '/sites', '/zh-CN/sites/1/domains?state=FAILED', '/audit-logs#top'])(
    '接受站内路径 %s',
    (path) => {
      expect(isSafeRedirectPath(path)).toBe(true);
    },
  );

  it.each([
    '',
    'sites',
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/\tevil',
    'javascript:alert(1)',
    undefined,
    null,
    42,
  ])('拒绝 %s', (path) => {
    expect(isSafeRedirectPath(path)).toBe(false);
  });
});

import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { CONTENT_SECURITY_POLICY } from './security-headers';

describe('security headers', () => {
  it('nginx 和 vite preview 使用同一份内容安全策略', () => {
    const nginx = readFileSync(
      new URL('../deploy/nginx/security-headers.conf', import.meta.url),
      'utf8',
    );
    expect(nginx).toContain(
      `add_header Content-Security-Policy "${CONTENT_SECURITY_POLICY}" always;`,
    );
  });
});

import { describe, expect, it } from 'vitest';

import { isZipFile, shortenHash } from './release';

describe('release', () => {
  it('按文件名或类型判断 zip', () => {
    expect(isZipFile({ name: 'dist.ZIP', type: '' })).toBe(true);
    expect(isZipFile({ name: 'dist', type: 'application/zip' })).toBe(true);
    expect(isZipFile({ name: 'dist.tar.gz', type: 'application/gzip' })).toBe(false);
  });

  it('短哈希', () => {
    expect(shortenHash('9f2c0000000000e41a')).toBe('9f2c…e41a');
    expect(shortenHash('abc')).toBe('abc');
  });
});

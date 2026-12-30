import { describe, expect, it } from 'vitest';

import { matchByText, normalizeQuery } from './palette-search';

describe('页面和操作的匹配', () => {
  it('去掉首尾空白,不区分大小写,按包含匹配', () => {
    const items = ['API Keys', 'Create API key', 'Sites'];
    expect(matchByText(items, (item) => item, normalizeQuery('  api K '))).toEqual([
      'API Keys',
      'Create API key',
    ]);
    expect(matchByText(items, (item) => item, normalizeQuery('zzz'))).toEqual([]);
  });
});

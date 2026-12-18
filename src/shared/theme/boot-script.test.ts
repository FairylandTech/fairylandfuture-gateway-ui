import { describe, expect, it } from 'vitest';

import script from '../../../public/boot.js?raw';

import { THEME_PREFERENCES, THEME_STORAGE_KEY } from './theme-preference';

describe('public/boot.js', () => {
  it('读取与主题设置相同的 key', () => {
    expect(script).toContain(`'${THEME_STORAGE_KEY}'`);
  });

  it('认识全部主题选项', () => {
    for (const preference of THEME_PREFERENCES) {
      expect(script).toContain(`'${preference}'`);
    }
  });
});

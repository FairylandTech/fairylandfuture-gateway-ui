import { describe, expect, it } from 'vitest';

import {
  addLanguagePrefix,
  getLanguageFromPath,
  stripLanguagePrefix,
  switchLanguageInPath,
} from './language';

describe('getLanguageFromPath', () => {
  it.each([
    ['/', 'en'],
    ['/sites', 'en'],
    ['/zh-CN', 'zh-CN'],
    ['/zh-CN/', 'zh-CN'],
    ['/zh-CN/sites/1', 'zh-CN'],
    ['/zh-cn/sites', 'zh-CN'],
    ['/zh-CNX/sites', 'en'],
    ['/sites/zh-CN', 'en'],
  ])('%s → %s', (path, language) => {
    expect(getLanguageFromPath(path)).toBe(language);
  });
});

describe('stripLanguagePrefix', () => {
  it.each([
    ['/zh-CN', '/'],
    ['/zh-CN/', '/'],
    ['/zh-CN/sites?q=a#top', '/sites?q=a#top'],
    ['/zh-CN?q=a', '/?q=a'],
    ['/sites', '/sites'],
  ])('%s → %s', (path, expected) => {
    expect(stripLanguagePrefix(path)).toBe(expected);
  });
});

describe('addLanguagePrefix', () => {
  it('英文不加前缀', () => {
    expect(addLanguagePrefix('/sites', 'en')).toBe('/sites');
    expect(addLanguagePrefix('/', 'en')).toBe('/');
  });

  it('中文加 /zh-CN,根路径不带末尾的斜杠', () => {
    expect(addLanguagePrefix('/sites/1/domains', 'zh-CN')).toBe('/zh-CN/sites/1/domains');
    expect(addLanguagePrefix('/', 'zh-CN')).toBe('/zh-CN');
    expect(addLanguagePrefix('/?q=a', 'zh-CN')).toBe('/zh-CN?q=a');
  });
});

describe('switchLanguageInPath', () => {
  it('保留路径、查询参数和锚点', () => {
    expect(switchLanguageInPath('/sites?owner=alice#x', 'zh-CN')).toBe(
      '/zh-CN/sites?owner=alice#x',
    );
    expect(switchLanguageInPath('/zh-CN/sites?owner=alice', 'en')).toBe('/sites?owner=alice');
    expect(switchLanguageInPath('/zh-CN', 'en')).toBe('/');
  });
});

import { describe, expect, it } from 'vitest';

import { isFoundByDomainOnly, isSearchable, MAX_SEARCH_LENGTH, type SiteSearchHit } from './search';

const HIT: SiteSearchHit = {
  id: 1,
  name: 'Shop',
  externalRef: 'order-42',
  domainCount: 3,
  matchedDomain: 'www.shop.example.com',
  matchedDomainCount: 1,
};

describe('搜索的关键字', () => {
  it('为空或超过上限时不请求', () => {
    expect(isSearchable('')).toBe(false);
    expect(isSearchable('a')).toBe(true);
    expect(isSearchable('a'.repeat(MAX_SEARCH_LENGTH))).toBe(true);
    expect(isSearchable('a'.repeat(MAX_SEARCH_LENGTH + 1))).toBe(false);
  });
});

describe('isFoundByDomainOnly', () => {
  it('名称或外部标识也匹配时不算', () => {
    expect(isFoundByDomainOnly(HIT, 'www')).toBe(true);
    expect(isFoundByDomainOnly(HIT, 'shop')).toBe(false);
    expect(isFoundByDomainOnly(HIT, 'order')).toBe(false);
    expect(isFoundByDomainOnly({ ...HIT, matchedDomain: null }, 'x')).toBe(false);
  });
});

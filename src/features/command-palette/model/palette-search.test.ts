import { describe, expect, it } from 'vitest';

import { matchByText, normalizeQuery } from './palette-search';

const UPSTREAMS = [
  { name: 'order-api', targets: ['backend:8080'] },
  { name: 'billing', targets: ['10.0.3.12:9000', '10.0.3.13:9000'] },
  { name: 'Orders-Legacy', targets: ['legacy:80'] },
];

describe('matchByText', () => {
  it('不区分大小写,按包含匹配任意一段文字', () => {
    const getTexts = (item: (typeof UPSTREAMS)[number]) => [item.name, ...item.targets];
    expect(matchByText(UPSTREAMS, getTexts, normalizeQuery('  ORDER '), 10).items).toEqual([
      UPSTREAMS[0],
      UPSTREAMS[2],
    ]);
    expect(matchByText(UPSTREAMS, getTexts, normalizeQuery('9000'), 10).items).toEqual([
      UPSTREAMS[1],
    ]);
  });

  it('只返回前几个,同时给出全部匹配的个数', () => {
    const result = matchByText(UPSTREAMS, (item) => [item.name], '', 2);
    expect(result.items).toHaveLength(2);
    expect(result.total).toBe(3);
  });
});

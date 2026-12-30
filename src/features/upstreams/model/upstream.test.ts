import { describe, expect, it } from 'vitest';

import { filterUpstreams, isValidTarget, isValidUpstreamName, parseTargetLines } from './upstream';

describe('后端的校验与 manager 一致', () => {
  it.each([
    ['order-api', true],
    ['a', true],
    ['0api', true],
    ['-api', false],
    ['Order', false],
    ['order_api', false],
    ['a'.repeat(63), true],
    ['a'.repeat(64), false],
  ])('名称 %s → %s', (name, expected) => {
    expect(isValidUpstreamName(name)).toBe(expected);
  });

  it.each([
    ['backend:8080', true],
    ['10.0.3.12:9000', true],
    ['my_app.internal:1', true],
    ['backend:65535', true],
    ['backend:65536', false],
    ['backend:0', false],
    ['Backend:80', false],
    ['backend', false],
    ['[::1]:80', false],
    ['http://backend:80', false],
  ])('地址 %s → %s', (target, expected) => {
    expect(isValidTarget(target)).toBe(expected);
  });

  it('多行地址:去掉空行,统计重复和格式不正确的行', () => {
    expect(parseTargetLines(' backend:8080\n\nbackend:8080\nbad\n10.0.0.1:80 ')).toEqual({
      targets: ['backend:8080', '10.0.0.1:80'],
      invalidLines: ['bad'],
      duplicateCount: 1,
    });
  });

  it('列表的搜索:名称或任意一个地址包含关键字,不区分大小写', () => {
    const upstreams = [
      { id: 1, name: 'order-api', targets: ['backend:8080'] },
      { id: 2, name: 'billing', targets: ['10.0.3.12:9000', '10.0.3.13:9001'] },
    ];
    expect(filterUpstreams(upstreams, ' ORDER ').map((item) => item.id)).toEqual([1]);
    expect(filterUpstreams(upstreams, '9001').map((item) => item.id)).toEqual([2]);
    expect(filterUpstreams(upstreams, '')).toHaveLength(2);
  });
});

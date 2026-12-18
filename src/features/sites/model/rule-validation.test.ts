import { describe, expect, it } from 'vitest';

import {
  findDuplicatePaths,
  isValidReadTimeout,
  validateRateLimit,
  validateRulePath,
} from './rule-validation';

describe('validateRulePath', () => {
  it.each(['/', '/api/', '/auth', '/docs/v1.2/', '/a_b~c-d.e/'])('接受 %s', (path) => {
    expect(validateRulePath(path)).toBeNull();
  });

  it.each([
    ['', 'required'],
    ['api', 'format'],
    ['/api//v1', 'format'],
    ['/api?x', 'format'],
    ['/中文', 'format'],
    ['/./', 'dotSegment'],
    ['/a/../b', 'dotSegment'],
    ['/.well-known/acme-challenge/x', 'reserved'],
    [`/${'a'.repeat(200)}`, 'tooLong'],
  ])('拒绝 %s:%s', (path, problem) => {
    expect(validateRulePath(path)).toBe(problem);
  });

  it('找出重复的路径', () => {
    expect([...findDuplicatePaths(['/', '/api/', '/', '/api'])]).toEqual(['/']);
  });
});

describe('validateRateLimit', () => {
  it('至少设置一个,较长时间的次数不能小于较短时间的', () => {
    expect(validateRateLimit({ second: null, minute: null, hour: null })).toBe('empty');
    expect(validateRateLimit({ second: 0, minute: null, hour: null })).toBe('notPositive');
    expect(validateRateLimit({ second: 10, minute: 5, hour: null })).toBe('order');
    expect(validateRateLimit({ second: 10, minute: null, hour: 5 })).toBe('order');
    expect(validateRateLimit({ second: 10, minute: 300, hour: null })).toBeNull();
    expect(validateRateLimit({ second: null, minute: null, hour: 100 })).toBeNull();
    expect(validateRateLimit({ second: 5, minute: 5, hour: 5 })).toBeNull();
  });
});

describe('isValidReadTimeout', () => {
  it('1 到 3600 秒的整数', () => {
    expect(isValidReadTimeout(1)).toBe(true);
    expect(isValidReadTimeout(3600)).toBe(true);
    expect(isValidReadTimeout(0)).toBe(false);
    expect(isValidReadTimeout(3601)).toBe(false);
    expect(isValidReadTimeout(1.5)).toBe(false);
  });
});

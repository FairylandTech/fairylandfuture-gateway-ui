import { describe, expect, it } from 'vitest';

import { filterUsers, isBuiltInAdmin, isValidUserName, sortUsers, type User } from './user';

function user(id: number, name: string): User {
  return { id, name, role: 'USER', isEnabled: true, createdAt: '2026-01-01T00:00:00Z' };
}

describe('user', () => {
  it.each([
    ['alice', true],
    ['a.b_c-d', true],
    ['0bot', true],
    ['.alice', false],
    ['Alice', false],
    ['alice smith', false],
    ['a'.repeat(63), true],
    ['a'.repeat(64), false],
  ])('用户名 %s → %s', (name, expected) => {
    expect(isValidUserName(name)).toBe(expected);
  });

  it('内置管理员是编号为 1 的用户,排在最前', () => {
    expect(isBuiltInAdmin(user(1, 'admin'))).toBe(true);
    expect(isBuiltInAdmin(user(2, 'admin2'))).toBe(false);
    expect(
      sortUsers([user(3, 'bob'), user(2, 'alice'), user(1, 'zed')]).map((item) => item.name),
    ).toEqual(['zed', 'alice', 'bob']);
  });

  it('列表的搜索:用户名包含关键字,不区分大小写', () => {
    const users = [user(1, 'admin'), user(2, 'alice')];
    expect(filterUsers(users, ' ALI ').map((item) => item.name)).toEqual(['alice']);
    expect(filterUsers(users, '')).toHaveLength(2);
  });
});

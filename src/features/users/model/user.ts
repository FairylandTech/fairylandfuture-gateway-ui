export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: number;
  name: string;
  role: UserRole;
  isEnabled: boolean;
  createdAt: string;
}

export interface UserInput {
  name: string;
  role: UserRole;
}

/** 内置管理员的编号。它不能停用、降级或删除,密钥在服务器的 .env 里 */
export const BUILT_IN_ADMIN_ID = 1;

const NAME_PATTERN = /^[a-z0-9][a-z0-9._-]{0,62}$/;

export function isBuiltInAdmin(user: Pick<User, 'id'>): boolean {
  return user.id === BUILT_IN_ADMIN_ID;
}

/** 小写字母、数字和 . _ -,以字母或数字开头,最长 63 个字符 */
export function isValidUserName(name: string): boolean {
  return NAME_PATTERN.test(name);
}

/** 内置管理员排在最前,其余按用户名 */
export function sortUsers(users: readonly User[]): User[] {
  return [...users].sort((left, right) =>
    isBuiltInAdmin(left) ? -1 : isBuiltInAdmin(right) ? 1 : left.name.localeCompare(right.name),
  );
}

/** 用户名包含关键字。不区分大小写,与全局搜索相同 */
export function filterUsers(users: readonly User[], query: string): User[] {
  const text = query.trim().toLowerCase();
  return users.filter((user) => user.name.toLowerCase().includes(text));
}

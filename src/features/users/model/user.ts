export type UserRole = 'ADMIN' | 'USER';

export interface User {
  id: number;
  name: string;
  role: UserRole;
  isEnabled: boolean;
  createdAt: string;
}

/** 内置管理员,不能停用、降级或删除 */
export const BUILT_IN_ADMIN_NAME = 'admin';

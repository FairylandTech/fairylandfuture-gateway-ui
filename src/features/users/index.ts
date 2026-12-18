import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export { USER_QUERY_KEYS, useUserQuery, useUsersQuery } from './api/user-queries';
export { type UserDetailLocationState } from './components/new-user-modal';
export { UserDangerZone, type OwnedSite } from './components/user-danger-zone';
export { UserHeader } from './components/user-header';
export { UserRoleCard } from './components/user-role-card';
export { UsersList } from './components/users-list';
export { BUILT_IN_ADMIN_ID, isBuiltInAdmin, type User, type UserRole } from './model/user';

export const USERS_LOCALES = { en, 'zh-CN': zhCN };

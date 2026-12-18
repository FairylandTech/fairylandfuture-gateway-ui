import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export { clearQueriesOnSignOut, connectSessionToHttpClient } from './api/session-client';
export { LoginForm, type LoginFormProps } from './components/login-form';
export { SessionGate } from './components/session-gate';
export {
  useCurrentUser,
  useIsAdmin,
  useIsCurrentApiKey,
  useSession,
  useSignOut,
} from './components/session-hooks';
export { SessionProvider } from './components/session-provider';
export { UserMenu } from './components/user-menu';
export { isAdmin, type CurrentUser, type UserRole } from './model/session';
export {
  createSessionStore,
  type SessionEndReason,
  type SessionStatus,
  type SessionStore,
} from './model/session-store';

export const AUTH_LOCALES = { en, 'zh-CN': zhCN };

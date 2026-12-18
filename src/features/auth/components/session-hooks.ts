import { useCallback, useContext } from 'react';
import { useStore } from 'zustand';

import { isAdmin, type CurrentUser } from '../model/session';
import type { SessionActions, SessionState, SessionStore } from '../model/session-store';
import { SessionContext } from './session-context';

function useSessionStore(): SessionStore {
  const store = useContext(SessionContext);
  if (!store) {
    throw new Error('SessionProvider is missing');
  }
  return store;
}

export function useSession<T>(selector: (state: SessionState & SessionActions) => T): T {
  return useStore(useSessionStore(), selector);
}

/** 当前用户。只在登录后的页面里使用 */
export function useCurrentUser(): CurrentUser | null {
  return useSession((state) => state.user);
}

export function useIsAdmin(): boolean {
  return useSession((state) => isAdmin(state.user));
}

/** 退出登录:清除密钥,查询缓存由 app 在会话结束时清除 */
export function useSignOut(): () => void {
  const endSession = useSession((state) => state.endSession);
  return () => endSession('signed-out');
}

/**
 * 判断一个 API Key 是不是当前登录用的:与当前密钥开头相同。只返回判断的函数,不把密钥交给调用方。
 */
export function useIsCurrentApiKey(): (prefix: string) => boolean {
  const apiKey = useSession((state) => state.apiKey);
  return useCallback(
    (prefix: string) => apiKey !== null && prefix !== '' && apiKey.startsWith(prefix),
    [apiKey],
  );
}

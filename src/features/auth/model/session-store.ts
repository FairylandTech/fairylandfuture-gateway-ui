import { createStore } from 'zustand/vanilla';

import type { CurrentUser, SessionPersistence } from './session';
import { clearSession, loadSession, saveSession, SESSION_STORAGE_KEY } from './session-storage';

/**
 * - checking:打开页面时有保存的密钥,正在用 GET /api/v1/me 验证
 * - signed-in:已登录
 * - signed-out:没有登录
 */
export type SessionStatus = 'checking' | 'signed-in' | 'signed-out';

/** 为什么回到了登录页。expired 时登录页说明登录已失效 */
export type SessionEndReason = 'expired' | 'signed-out';

export interface SessionState {
  status: SessionStatus;
  apiKey: string | null;
  user: CurrentUser | null;
  persistence: SessionPersistence | null;
  endReason: SessionEndReason | null;
}

export interface SessionActions {
  signIn: (apiKey: string, user: CurrentUser, isRemembered: boolean) => void;
  /** 打开页面时验证保存的密钥成功 */
  confirmSession: (user: CurrentUser) => void;
  endSession: (reason: SessionEndReason) => void;
  clearEndReason: () => void;
}

export type SessionStore = ReturnType<typeof createSessionStore>;

const SIGNED_OUT: SessionState = {
  status: 'signed-out',
  apiKey: null,
  user: null,
  persistence: null,
  endReason: null,
};

function getInitialState(): SessionState {
  const stored = loadSession();
  if (!stored) {
    return SIGNED_OUT;
  }
  return {
    status: 'checking',
    apiKey: stored.apiKey,
    user: stored.user,
    persistence: stored.persistence,
    endReason: null,
  };
}

export function createSessionStore() {
  return createStore<SessionState & SessionActions>()((set, get) => ({
    ...getInitialState(),
    signIn: (apiKey, user, isRemembered) => {
      const persistence: SessionPersistence = isRemembered ? 'device' : 'tab';
      saveSession({ apiKey, user }, persistence);
      set({ status: 'signed-in', apiKey, user, persistence, endReason: null });
    },
    confirmSession: (user) => {
      const { apiKey, persistence } = get();
      if (apiKey && persistence) {
        saveSession({ apiKey, user }, persistence);
        set({ status: 'signed-in', user });
      }
    },
    endSession: (reason) => {
      clearSession();
      set({ ...SIGNED_OUT, endReason: reason });
    },
    clearEndReason: () => set({ endReason: null }),
  }));
}

/**
 * 用了“记住我”时,其他标签页退出登录(localStorage 里的会话被删除),这里也一起退出。
 * 返回取消监听的函数。
 */
export function syncSessionAcrossTabs(store: SessionStore): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== SESSION_STORAGE_KEY) {
      return;
    }
    if (event.storageArea !== window.localStorage || event.newValue !== null) {
      return;
    }
    const { status, persistence } = store.getState();
    if (status !== 'signed-out' && persistence === 'device') {
      store.getState().endSession('signed-out');
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}

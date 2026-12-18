import { isCurrentUser, type SessionPersistence, type StoredSession } from './session';

/** 会话保存在浏览器里的 key。sessionStorage 和 localStorage 同时只有一处有值 */
export const SESSION_STORAGE_KEY = 'fairyland-gateway:session';

function getStorage(persistence: SessionPersistence): Storage | undefined {
  try {
    return persistence === 'device' ? window.localStorage : window.sessionStorage;
  } catch {
    return undefined;
  }
}

export function parseStoredSession(raw: string | null): StoredSession | undefined {
  if (!raw) {
    return undefined;
  }
  try {
    const value = JSON.parse(raw) as Partial<StoredSession>;
    if (typeof value.apiKey === 'string' && value.apiKey !== '' && isCurrentUser(value.user)) {
      return { apiKey: value.apiKey, user: value.user };
    }
  } catch {
    // 内容损坏时当作没有登录
  }
  return undefined;
}

export interface LoadedSession extends StoredSession {
  persistence: SessionPersistence;
}

/** 读取保存的会话。当前标签页的优先 */
export function loadSession(): LoadedSession | undefined {
  for (const persistence of ['tab', 'device'] as const) {
    const session = parseStoredSession(
      getStorage(persistence)?.getItem(SESSION_STORAGE_KEY) ?? null,
    );
    if (session) {
      return { ...session, persistence };
    }
  }
  return undefined;
}

export function saveSession(session: StoredSession, persistence: SessionPersistence): void {
  const other: SessionPersistence = persistence === 'device' ? 'tab' : 'device';
  try {
    getStorage(other)?.removeItem(SESSION_STORAGE_KEY);
    getStorage(persistence)?.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // 浏览器禁用了存储时只在内存里有效
  }
}

export function clearSession(): void {
  try {
    getStorage('tab')?.removeItem(SESSION_STORAGE_KEY);
    getStorage('device')?.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // 同上
  }
}

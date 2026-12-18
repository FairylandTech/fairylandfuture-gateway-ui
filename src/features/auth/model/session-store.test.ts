import { describe, expect, it } from 'vitest';

import { isValidApiKeyFormat, normalizeApiKey } from './session';
import { createSessionStore, syncSessionAcrossTabs } from './session-store';
import { SESSION_STORAGE_KEY } from './session-storage';

const USER = { id: 1, name: 'admin', role: 'ADMIN' } as const;

describe('密钥的格式', () => {
  it('去掉首尾空格,只接受可见的 ASCII 字符', () => {
    expect(normalizeApiKey('  gwk_abc  ')).toBe('gwk_abc');
    expect(isValidApiKeyFormat('gwk_abc123')).toBe(true);
    expect(isValidApiKeyFormat('')).toBe(false);
    expect(isValidApiKeyFormat('gwk abc')).toBe(false);
    expect(isValidApiKeyFormat('gwk_密钥')).toBe(false);
  });
});

describe('会话的保存', () => {
  it('不勾选“记住我”:存在 sessionStorage', () => {
    const store = createSessionStore();
    store.getState().signIn('gwk_tab', USER, false);
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toContain('gwk_tab');
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('勾选“记住我”:存在 localStorage,同一时间只存在一处', () => {
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ apiKey: 'old', user: USER }),
    );
    const store = createSessionStore();
    store.getState().signIn('gwk_device', USER, true);
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toContain('gwk_device');
    expect(window.sessionStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('打开页面时有保存的密钥,先进入验证状态', () => {
    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ apiKey: 'gwk_saved', user: USER }),
    );
    const store = createSessionStore();
    expect(store.getState()).toMatchObject({
      status: 'checking',
      apiKey: 'gwk_saved',
      persistence: 'device',
    });
  });

  it('内容损坏时当作没有登录', () => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, '{not json');
    expect(createSessionStore().getState().status).toBe('signed-out');
  });

  it('结束会话时清除两处的密钥,并记下原因', () => {
    const store = createSessionStore();
    store.getState().signIn('gwk_device', USER, true);
    store.getState().endSession('expired');
    expect(store.getState()).toMatchObject({
      status: 'signed-out',
      apiKey: null,
      endReason: 'expired',
    });
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it('用了“记住我”时,其他标签页退出后这里也退出', () => {
    const store = createSessionStore();
    store.getState().signIn('gwk_device', USER, true);
    const stop = syncSessionAcrossTabs(store);

    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: SESSION_STORAGE_KEY,
        newValue: null,
        storageArea: window.localStorage,
      }),
    );

    expect(store.getState().status).toBe('signed-out');
    stop();
  });

  it('只在当前标签页登录时,不受其他标签页影响', () => {
    const store = createSessionStore();
    store.getState().signIn('gwk_tab', USER, false);
    const stop = syncSessionAcrossTabs(store);

    window.dispatchEvent(
      new StorageEvent('storage', {
        key: SESSION_STORAGE_KEY,
        newValue: null,
        storageArea: window.localStorage,
      }),
    );

    expect(store.getState().status).toBe('signed-in');
    stop();
  });
});

import type { QueryClient } from '@tanstack/react-query';

import { configureHttpClient } from '@/shared/api/http-client';

import type { SessionStore } from '../model/session-store';

/**
 * 请求封装从会话取密钥。任何用会话密钥的请求返回 401 时,结束会话并说明登录已失效。
 */
export function connectSessionToHttpClient(store: SessionStore): void {
  configureHttpClient({
    getApiKey: () => store.getState().apiKey,
    onUnauthorized: () => {
      if (store.getState().status !== 'signed-out') {
        store.getState().endSession('expired');
      }
    },
  });
}

/** 退出登录或登录失效时,取消进行中的请求并清除查询缓存。返回取消监听的函数 */
export function clearQueriesOnSignOut(store: SessionStore, queryClient: QueryClient): () => void {
  return store.subscribe((state, previous) => {
    if (previous.status !== 'signed-out' && state.status === 'signed-out') {
      void queryClient.cancelQueries();
      queryClient.clear();
    }
  });
}

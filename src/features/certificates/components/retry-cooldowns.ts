import { create } from 'zustand';

interface RetryCooldownState {
  /** key 是“站点编号 域名”,值是可以再次重试的时间(毫秒) */
  retryAt: Record<string, number>;
  setRetryAt: (siteId: number, domains: readonly string[], retryAt: number) => void;
}

/**
 * 证书的手动重试 15 分钟内只能一次。后端没有返回上次尝试的时间,所以记下这次会话里重试过的域名,
 * 以及 RETRY_COOLDOWN 给出的时间。刷新页面后丢失,这时以后端的结果为准。
 */
export const useRetryCooldowns = create<RetryCooldownState>((set) => ({
  retryAt: {},
  setRetryAt: (siteId, domains, retryAt) =>
    set((state) => {
      const next = { ...state.retryAt };
      for (const domain of domains) {
        next[cooldownKey(siteId, domain)] = retryAt;
      }
      return { retryAt: next };
    }),
}));

export function cooldownKey(siteId: number, domain: string): string {
  return `${String(siteId)} ${domain}`;
}

import { useMutation, useQuery } from '@tanstack/react-query';

import type { CurrentUser } from '../model/session';
import { getMe } from './auth-api';

export const AUTH_QUERY_KEYS = {
  // 查询 key 里不放密钥
  sessionCheck: ['auth', 'session-check'] as const,
};

/** 打开页面时验证保存的密钥 */
export function useSessionCheckQuery(apiKey: string | null, isEnabled: boolean) {
  return useQuery({
    queryKey: AUTH_QUERY_KEYS.sessionCheck,
    queryFn: ({ signal }) => getMe({ apiKey: apiKey ?? '', signal }),
    enabled: isEnabled && apiKey !== null,
    retry: false,
    gcTime: 0,
    staleTime: 0,
  });
}

/** 登录:用 GET /api/v1/me 验证密钥 */
export function useSignInMutation() {
  return useMutation<CurrentUser, unknown, string>({
    mutationFn: (apiKey) => getMe({ apiKey }),
  });
}

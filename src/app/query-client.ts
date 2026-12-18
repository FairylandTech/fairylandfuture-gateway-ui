import { QueryClient } from '@tanstack/react-query';

import { isClientError } from '@/shared/api/api-error';

/** 查询失败后最多重试的次数。4xx 不重试 */
const MAX_QUERY_RETRIES = 2;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) => !isClientError(error) && failureCount < MAX_QUERY_RETRIES,
        staleTime: 30_000,
      },
      mutations: {
        // 修改类请求不自动重试
        retry: false,
      },
    },
  });
}

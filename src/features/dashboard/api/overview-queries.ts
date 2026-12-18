import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getOverview } from './overview-api';

export const OVERVIEW_QUERY_KEYS = {
  overview: ['overview'] as const,
};

export function useOverviewQuery() {
  return useQuery({
    queryKey: OVERVIEW_QUERY_KEYS.overview,
    queryFn: ({ signal }) => getOverview(signal),
    // 站点和域名在别的页面改动后回到总览,要看到新的数量;先显示上次的,再刷新
    staleTime: 0,
  });
}

/** 让总览的数量重新加载 */
export function useRefreshOverview(): () => void {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: OVERVIEW_QUERY_KEYS.overview });
  };
}

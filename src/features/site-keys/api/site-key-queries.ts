import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createSiteKey, deleteSiteKey, listSiteKeys } from './site-key-api';

export const SITE_KEY_QUERY_KEYS = {
  site: (siteId: number) => ['site-keys', 'site', siteId] as const,
};

export function useSiteKeysQuery(siteId: number) {
  return useQuery({
    queryKey: SITE_KEY_QUERY_KEYS.site(siteId),
    queryFn: ({ signal }) => listSiteKeys(siteId, signal),
  });
}

/**
 * 创建访问密钥。完整的密钥不留在查询缓存里:调用方取出后立即 reset,gcTime 为 0 时随之清除。
 */
export function useCreateSiteKeyMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => createSiteKey(siteId, name),
    gcTime: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SITE_KEY_QUERY_KEYS.site(siteId) }),
  });
}

export function useDeleteSiteKeyMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (keyId: number) => deleteSiteKey(siteId, keyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SITE_KEY_QUERY_KEYS.site(siteId) }),
  });
}

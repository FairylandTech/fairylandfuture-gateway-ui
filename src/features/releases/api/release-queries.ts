import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { activateRelease, listReleases, uploadRelease } from './release-api';

export const RELEASE_QUERY_KEYS = {
  site: (siteId: number) => ['releases', 'site', siteId] as const,
};

/** 站点的 currentRelease 也会变,发布和切换后让站点重新加载 */
const SITES_KEY = ['sites'] as const;

export function useReleasesQuery(siteId: number) {
  return useQuery({
    queryKey: RELEASE_QUERY_KEYS.site(siteId),
    queryFn: ({ signal }) => listReleases(siteId, signal),
  });
}

export function useUploadReleaseMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      file,
      signal,
      onProgress,
    }: {
      file: Blob;
      signal: AbortSignal;
      onProgress: (loaded: number, total: number) => void;
    }) => uploadRelease(siteId, file, { signal, onProgress }),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: RELEASE_QUERY_KEYS.site(siteId) }),
        queryClient.invalidateQueries({ queryKey: SITES_KEY }),
      ]);
    },
  });
}

export function useActivateReleaseMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (number: number) => activateRelease(siteId, number),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: RELEASE_QUERY_KEYS.site(siteId) }),
        queryClient.invalidateQueries({ queryKey: SITES_KEY }),
      ]);
    },
  });
}

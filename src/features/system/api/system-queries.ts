import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getSystemStatus, retryAdminCertificate } from './system-api';

/** 系统状态定时刷新。页面不可见时 TanStack Query 自动暂停 */
const SYSTEM_STATUS_REFRESH_MS = 30_000;

export const SYSTEM_QUERY_KEYS = {
  status: ['system', 'status'] as const,
};

export function useSystemStatusQuery({ isEnabled = true }: { isEnabled?: boolean } = {}) {
  return useQuery({
    queryKey: SYSTEM_QUERY_KEYS.status,
    queryFn: ({ signal }) => getSystemStatus(signal),
    enabled: isEnabled,
    refetchInterval: SYSTEM_STATUS_REFRESH_MS,
  });
}

export function useRetryAdminCertificateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => retryAdminCertificate(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SYSTEM_QUERY_KEYS.status }),
  });
}

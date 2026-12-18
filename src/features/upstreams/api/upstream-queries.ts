import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { UpstreamInput } from '../model/upstream';
import { createUpstream, deleteUpstream, listUpstreams, updateUpstream } from './upstream-api';

export const UPSTREAM_QUERY_KEYS = {
  all: ['upstreams'] as const,
  list: ['upstreams', 'list'] as const,
};

/** 全部后端。列表页、规则表单和全局搜索共用这一份缓存 */
export function useUpstreamsQuery({ isEnabled = true }: { isEnabled?: boolean } = {}) {
  return useQuery({
    queryKey: UPSTREAM_QUERY_KEYS.list,
    queryFn: ({ signal }) => listUpstreams(signal),
    enabled: isEnabled,
  });
}

export function useCreateUpstreamMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpstreamInput) => createUpstream(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: UPSTREAM_QUERY_KEYS.all }),
  });
}

export function useUpdateUpstreamMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpstreamInput }) => updateUpstream(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: UPSTREAM_QUERY_KEYS.all }),
  });
}

export function useDeleteUpstreamMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteUpstream(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: UPSTREAM_QUERY_KEYS.all }),
  });
}

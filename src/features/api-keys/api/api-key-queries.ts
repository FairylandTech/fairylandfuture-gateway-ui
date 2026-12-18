import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { ApiKeyInput } from '../model/api-key';
import {
  createMyApiKey,
  createUserApiKey,
  deleteApiKey,
  listMyApiKeys,
  listUserApiKeys,
} from './api-key-api';

export const API_KEY_QUERY_KEYS = {
  all: ['api-keys'] as const,
  mine: ['api-keys', 'mine'] as const,
  user: (userId: number) => ['api-keys', 'user', userId] as const,
};

export function useMyApiKeysQuery() {
  return useQuery({
    queryKey: API_KEY_QUERY_KEYS.mine,
    queryFn: ({ signal }) => listMyApiKeys(signal),
  });
}

export function useUserApiKeysQuery(userId: number) {
  return useQuery({
    queryKey: API_KEY_QUERY_KEYS.user(userId),
    queryFn: ({ signal }) => listUserApiKeys(userId, signal),
  });
}

/**
 * 创建 API Key。target 是 'me' 或用户编号。完整的密钥不留在查询缓存里:
 * 调用方取出后立即 reset,gcTime 为 0 时随之清除。
 */
export function useCreateApiKeyMutation(target: 'me' | number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ApiKeyInput) =>
      target === 'me' ? createMyApiKey(input) : createUserApiKey(target, input),
    gcTime: 0,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: API_KEY_QUERY_KEYS.all }),
  });
}

export function useDeleteApiKeyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (keyId: number) => deleteApiKey(keyId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: API_KEY_QUERY_KEYS.all }),
  });
}

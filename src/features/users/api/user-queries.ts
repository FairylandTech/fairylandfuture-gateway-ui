import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { User, UserInput, UserRole } from '../model/user';
import { createUser, deleteUser, getUser, listUsers, updateUser } from './user-api';

export const USER_QUERY_KEYS = {
  all: ['users'] as const,
  list: ['users', 'list'] as const,
  detail: (userId: number) => ['users', 'detail', userId] as const,
};

/** 全部用户。只有管理员能请求,普通用户传 isEnabled: false */
export function useUsersQuery({ isEnabled = true }: { isEnabled?: boolean } = {}) {
  return useQuery({
    queryKey: USER_QUERY_KEYS.list,
    queryFn: ({ signal }) => listUsers(signal),
    enabled: isEnabled,
  });
}

export function getUserQueryOptions(userId: number) {
  return queryOptions({
    queryKey: USER_QUERY_KEYS.detail(userId),
    queryFn: ({ signal }) => getUser(userId, signal),
  });
}

export function useUserQuery(userId: number) {
  const queryClient = useQueryClient();
  return useQuery({
    ...getUserQueryOptions(userId),
    enabled: Number.isInteger(userId) && userId > 0,
    placeholderData: () =>
      queryClient.getQueryData<User[]>(USER_QUERY_KEYS.list)?.find((user) => user.id === userId),
  });
}

export function useCreateUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UserInput) => createUser(input),
    onSuccess: (user) => {
      queryClient.setQueryData(USER_QUERY_KEYS.detail(user.id), user);
      void queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.list });
    },
  });
}

export function useUpdateUserMutation(userId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: { role: UserRole; isEnabled: boolean }) => updateUser(userId, change),
    onSuccess: (user) => {
      queryClient.setQueryData(USER_QUERY_KEYS.detail(userId), user);
      void queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.list });
      // 停用后这个用户的密钥失效
      void queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
  });
}

export function useDeleteUserMutation(userId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteUser(userId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: USER_QUERY_KEYS.detail(userId) });
      void queryClient.invalidateQueries({ queryKey: USER_QUERY_KEYS.list });
    },
  });
}

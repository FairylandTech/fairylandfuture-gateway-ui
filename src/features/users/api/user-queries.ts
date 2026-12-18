import { useQuery } from '@tanstack/react-query';

import { listUsers } from './user-api';

export const USER_QUERY_KEYS = {
  all: ['users'] as const,
  list: ['users', 'list'] as const,
};

/** 全部用户。只有管理员能请求,普通用户传 isEnabled: false */
export function useUsersQuery({ isEnabled = true }: { isEnabled?: boolean } = {}) {
  return useQuery({
    queryKey: USER_QUERY_KEYS.list,
    queryFn: ({ signal }) => listUsers(signal),
    enabled: isEnabled,
  });
}

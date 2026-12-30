import { useQuery } from '@tanstack/react-query';

import { isSearchable } from '../model/search';
import { searchAll } from './search-api';

/**
 * 按关键字搜索。关键字变化时,还没有完成的旧请求由查询取消。
 * 不保留上一个关键字的结果,否则会显示在新的关键字下面。
 */
export function useSearchQuery(normalizedQuery: string) {
  return useQuery({
    queryKey: ['search', normalizedQuery],
    queryFn: ({ signal }) => searchAll(normalizedQuery, signal),
    enabled: isSearchable(normalizedQuery),
  });
}

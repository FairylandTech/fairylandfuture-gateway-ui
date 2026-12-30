import { useSearchParams } from 'react-router';

const QUERY_PARAM = 'q';

/** 列表的搜索词,写在地址的 ?q= 里,刷新和分享链接后不丢 */
export function useSearchQueryParam(): [string, (query: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams();
  const setQuery = (query: string) => {
    const next = new URLSearchParams(searchParams);
    if (query === '') {
      next.delete(QUERY_PARAM);
    } else {
      next.set(QUERY_PARAM, query);
    }
    setSearchParams(next, { replace: true });
  };
  return [searchParams.get(QUERY_PARAM) ?? '', setQuery];
}

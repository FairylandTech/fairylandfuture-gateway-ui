import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  ATTENTION_PAGE_SIZE,
  getNextCertificateBefore,
  type Certificate,
} from '../model/certificate';
import {
  listCertificates,
  listSiteCertificates,
  retryCertificate,
  retryFailedCertificates,
} from './certificate-api';

/** 有证书在等待签发时,定时刷新状态 */
const PENDING_REFRESH_MS = 30_000;

export const CERTIFICATE_QUERY_KEYS = {
  all: ['certificates'] as const,
  site: (siteId: number) => ['certificates', 'site', siteId] as const,
  attention: ['certificates', 'attention'] as const,
};

/** 需要处理的证书(跨站点),向下加载更多 */
export function useAttentionCertificatesInfiniteQuery() {
  return useInfiniteQuery({
    queryKey: CERTIFICATE_QUERY_KEYS.attention,
    queryFn: ({ pageParam, signal }) =>
      listCertificates({
        isAttentionOnly: true,
        limit: ATTENTION_PAGE_SIZE,
        before: pageParam,
        signal,
      }),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage) => getNextCertificateBefore(lastPage, ATTENTION_PAGE_SIZE),
  });
}

export function useSiteCertificatesQuery(siteId: number) {
  return useQuery({
    queryKey: CERTIFICATE_QUERY_KEYS.site(siteId),
    queryFn: ({ signal }) => listSiteCertificates(siteId, signal),
    refetchInterval: (query) =>
      query.state.data?.some((certificate) => certificate.state === 'PENDING')
        ? PENDING_REFRESH_MS
        : false,
  });
}

function replaceCertificates(
  previous: Certificate[] | undefined,
  changed: Certificate[],
): Certificate[] | undefined {
  if (!previous) {
    return previous;
  }
  const byDomain = new Map(changed.map((certificate) => [certificate.domain, certificate]));
  return previous.map((certificate) => byDomain.get(certificate.domain) ?? certificate);
}

export function useRetryCertificateMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (domain: string) => retryCertificate(siteId, domain),
    onSuccess: (certificate) => {
      queryClient.setQueryData<Certificate[]>(CERTIFICATE_QUERY_KEYS.site(siteId), (previous) =>
        replaceCertificates(previous, [certificate]),
      );
      // 总览里的“需要处理”跟着刷新
      void queryClient.invalidateQueries({ queryKey: CERTIFICATE_QUERY_KEYS.attention });
    },
  });
}

export function useRetryFailedCertificatesMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => retryFailedCertificates(siteId),
    onSuccess: (certificates) => {
      queryClient.setQueryData(CERTIFICATE_QUERY_KEYS.site(siteId), certificates);
      void queryClient.invalidateQueries({ queryKey: CERTIFICATE_QUERY_KEYS.attention });
    },
  });
}

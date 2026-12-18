import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Certificate } from '../model/certificate';
import { listSiteCertificates, retryCertificate, retryFailedCertificates } from './certificate-api';

/** 有证书在等待签发时,定时刷新状态 */
const PENDING_REFRESH_MS = 30_000;

export const CERTIFICATE_QUERY_KEYS = {
  all: ['certificates'] as const,
  site: (siteId: number) => ['certificates', 'site', siteId] as const,
};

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
    },
  });
}

export function useRetryFailedCertificatesMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => retryFailedCertificates(siteId),
    onSuccess: (certificates) => {
      queryClient.setQueryData(CERTIFICATE_QUERY_KEYS.site(siteId), certificates);
    },
  });
}

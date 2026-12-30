import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { CERTIFICATE_QUERY_KEYS } from '@/features/certificates';
import { PLUGIN_QUERY_KEYS } from '@/features/plugins';
import { chunk, runWithConcurrency } from '@/shared/lib/batch';

import {
  SiteHasNoDomainsError,
  type BatchProgress,
  type DomainBindResult,
} from '../model/domain-bind';
import {
  MAX_DOMAINS_PER_REQUEST,
  type NewSiteInput,
  type Site,
  type SiteInput,
} from '../model/site';
import { canUpdateSite } from '../model/site-form';
import {
  addDomains,
  createSite,
  deleteSite,
  getSite,
  listSites,
  moveDomains,
  removeDomain,
  updateSite,
} from './site-api';

/** 同时进行的移除请求。后端只有单个域名的移除接口 */
const REMOVE_CONCURRENCY = 4;

export const SITE_QUERY_KEYS = {
  all: ['sites'] as const,
  list: ['sites', 'list'] as const,
  detail: (siteId: number) => ['sites', 'detail', siteId] as const,
};

/** 全部站点和它们的全部域名。列表、移动域名的目标共用这一份缓存 */
export function useSitesQuery({ isEnabled = true }: { isEnabled?: boolean } = {}) {
  return useQuery({
    queryKey: SITE_QUERY_KEYS.list,
    queryFn: ({ signal }) => listSites(signal),
    enabled: isEnabled,
  });
}

export function getSiteQueryOptions(siteId: number) {
  return queryOptions({
    queryKey: SITE_QUERY_KEYS.detail(siteId),
    queryFn: ({ signal }) => getSite(siteId, signal),
  });
}

export function useSiteQuery(siteId: number) {
  const queryClient = useQueryClient();
  return useQuery({
    ...getSiteQueryOptions(siteId),
    enabled: Number.isInteger(siteId) && siteId > 0,
    // 从列表进入时先显示列表里的数据,同时重新读取
    placeholderData: () =>
      queryClient.getQueryData<Site[]>(SITE_QUERY_KEYS.list)?.find((site) => site.id === siteId),
  });
}

function storeSite(queryClient: QueryClient, site: Site) {
  queryClient.setQueryData(SITE_QUERY_KEYS.detail(site.id), site);
  void queryClient.invalidateQueries({ queryKey: SITE_QUERY_KEYS.list });
  // 规则可能有增减或改了类型,最终生效的插件随之变化
  void queryClient.invalidateQueries({ queryKey: PLUGIN_QUERY_KEYS.site(site.id) });
}

async function refreshSiteAndCertificates(queryClient: QueryClient, siteId: number) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: SITE_QUERY_KEYS.detail(siteId) }),
    queryClient.invalidateQueries({ queryKey: SITE_QUERY_KEYS.list }),
    queryClient.invalidateQueries({ queryKey: CERTIFICATE_QUERY_KEYS.site(siteId) }),
  ]);
}

export function useCreateSiteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewSiteInput) => createSite(input),
    onSuccess: (site) => storeSite(queryClient, site),
  });
}

/**
 * 修改站点要提交全部内容。保存前重新读取最新的站点,用它补齐表单里没有的部分,
 * 避免用打开表单时的旧域名覆盖期间增加的域名。
 */
export function useUpdateSiteMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (buildInput: (latest: Site) => SiteInput) => {
      const latest = await getSite(siteId);
      queryClient.setQueryData(SITE_QUERY_KEYS.detail(siteId), latest);
      if (!canUpdateSite(latest)) {
        throw new SiteHasNoDomainsError();
      }
      return updateSite(siteId, buildInput(latest));
    },
    onSuccess: (site) => storeSite(queryClient, site),
  });
}

/** 不管缓存是否过期,重新读取站点 */
export function useReloadSite(siteId: number): () => Promise<Site> {
  const queryClient = useQueryClient();
  return () => queryClient.query({ ...getSiteQueryOptions(siteId), staleTime: 0 });
}

export function useDeleteSiteMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => deleteSite(siteId),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: SITE_QUERY_KEYS.detail(siteId) });
      queryClient.removeQueries({ queryKey: CERTIFICATE_QUERY_KEYS.site(siteId) });
      queryClient.removeQueries({ queryKey: PLUGIN_QUERY_KEYS.site(siteId) });
      void queryClient.invalidateQueries({ queryKey: SITE_QUERY_KEYS.list });
    },
  });
}

export interface AddDomainsOutcome {
  results: DomainBindResult[];
  /** 中途失败时的错误。之前的批次已经生效 */
  error: unknown;
}

/** 增加域名。超过 1000 个时分批提交,汇总结果 */
export function useAddDomainsMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      domains,
      onProgress,
    }: {
      domains: readonly string[];
      onProgress?: (progress: BatchProgress) => void;
    }): Promise<AddDomainsOutcome> => {
      const results: DomainBindResult[] = [];
      onProgress?.({ completed: 0, total: domains.length });
      try {
        for (const batch of chunk(domains, MAX_DOMAINS_PER_REQUEST)) {
          results.push(...(await addDomains(siteId, batch)));
          onProgress?.({ completed: results.length, total: domains.length });
        }
        return { results, error: undefined };
      } catch (error) {
        return { results, error };
      }
    },
    onSettled: () => refreshSiteAndCertificates(queryClient, siteId),
  });
}

export interface RemoveDomainsOutcome {
  removed: string[];
  failed: { domain: string; error: unknown }[];
}

/** 移除域名。每个域名一个请求,同时最多几个 */
export function useRemoveDomainsMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      domains,
      onProgress,
    }: {
      domains: readonly string[];
      onProgress?: (progress: BatchProgress) => void;
    }): Promise<RemoveDomainsOutcome> => {
      const settled = await runWithConcurrency(
        domains,
        REMOVE_CONCURRENCY,
        (domain) => removeDomain(siteId, domain),
        (completed, total) => onProgress?.({ completed, total }),
      );
      const outcome: RemoveDomainsOutcome = { removed: [], failed: [] };
      settled.forEach((result, index) => {
        const domain = domains[index] ?? '';
        if (result.status === 'fulfilled') {
          outcome.removed.push(domain);
        } else {
          outcome.failed.push({ domain, error: result.reason });
        }
      });
      return outcome;
    },
    onSettled: () => refreshSiteAndCertificates(queryClient, siteId),
  });
}

export interface MoveDomainsOutcome {
  movedCount: number;
  /** 中途失败时的错误。每一批全有或全无,之前的批次已经生效 */
  error: unknown;
}

/** 把域名移到另一个站点。超过 1000 个时分批提交 */
export function useMoveDomainsMutation(siteId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      targetSiteId,
      domains,
      onProgress,
    }: {
      targetSiteId: number;
      domains: readonly string[];
      onProgress?: (progress: BatchProgress) => void;
    }): Promise<MoveDomainsOutcome> => {
      let movedCount = 0;
      onProgress?.({ completed: 0, total: domains.length });
      try {
        for (const batch of chunk(domains, MAX_DOMAINS_PER_REQUEST)) {
          await moveDomains(siteId, targetSiteId, batch);
          movedCount += batch.length;
          onProgress?.({ completed: movedCount, total: domains.length });
        }
        return { movedCount, error: undefined };
      } catch (error) {
        return { movedCount, error };
      }
    },
    onSettled: async (_data, _error, variables) => {
      await Promise.all([
        refreshSiteAndCertificates(queryClient, siteId),
        refreshSiteAndCertificates(queryClient, variables.targetSiteId),
      ]);
    },
  });
}

import type { ApiSchemas } from '@/shared/api/api-schemas';
import { apiRequest } from '@/shared/api/http-client';

import type { Overview } from '../model/overview';

function toOverview(response: ApiSchemas['OverviewResponse']): Overview {
  const certificates = response.certificates ?? {};
  return {
    sites: response.sites ?? 0,
    domains: response.domains ?? 0,
    upstreams: response.upstreams ?? 0,
    certificates: {
      active: certificates.active ?? 0,
      pending: certificates.pending ?? 0,
      failed: certificates.failed ?? 0,
      expired: certificates.expired ?? 0,
      renewalFailing: certificates.renewalFailing ?? 0,
      waitingDns: certificates.waitingDns ?? 0,
    },
  };
}

/** 站点、域名、后端的数量,以及证书按状态的数量 */
export async function getOverview(signal?: AbortSignal): Promise<Overview> {
  return toOverview(await apiRequest<ApiSchemas['OverviewResponse']>('/overview', { signal }));
}

import { useMemo } from 'react';

import { useIsAdmin } from '@/features/auth';
import { buildUpstreamUsage, useSitesQuery } from '@/features/sites';
import { UpstreamsList } from '@/features/upstreams';

export function UpstreamsPage() {
  const isAdmin = useIsAdmin();
  // 只有管理员能看到全部站点,才能说清每个后端被哪些站点使用
  const sitesQuery = useSitesQuery({ isEnabled: isAdmin });
  const usage = useMemo(
    () => (sitesQuery.data ? buildUpstreamUsage(sitesQuery.data) : undefined),
    [sitesQuery.data],
  );
  return <UpstreamsList usage={isAdmin ? usage : undefined} />;
}

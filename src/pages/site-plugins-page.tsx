import { useQueryClient } from '@tanstack/react-query';

import { SitePluginsPanel } from '@/features/plugins';
import { useSiteKeysQuery } from '@/features/site-keys';
import { SITE_QUERY_KEYS } from '@/features/sites';

import { useSiteOutlet } from './use-site-outlet';

export function SitePluginsPage() {
  const site = useSiteOutlet();
  const queryClient = useQueryClient();
  const keysQuery = useSiteKeysQuery(site.id);
  return (
    <SitePluginsPanel
      siteId={site.id}
      rules={site.rules}
      accessKeyCount={keysQuery.data?.length}
      onChanged={() => void queryClient.invalidateQueries({ queryKey: SITE_QUERY_KEYS.all })}
    />
  );
}

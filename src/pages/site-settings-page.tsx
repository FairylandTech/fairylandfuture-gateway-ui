import { useReleasesQuery } from '@/features/releases';
import { useSiteKeysQuery } from '@/features/site-keys';
import { SiteSettings } from '@/features/sites';

import { useSiteOutlet } from './use-site-outlet';

export function SiteSettingsPage() {
  const site = useSiteOutlet();
  const keysQuery = useSiteKeysQuery(site.id);
  const releasesQuery = useReleasesQuery(site.id);
  return (
    <SiteSettings
      key={site.id}
      site={site}
      accessKeyCount={keysQuery.data?.length}
      releaseCount={releasesQuery.data?.length}
    />
  );
}

import { CurrentReleaseCard } from '@/features/releases';
import { useSiteKeysQuery } from '@/features/site-keys';
import { SiteOverview } from '@/features/sites';

import { useSiteOutlet } from './use-site-outlet';

export function SiteOverviewPage() {
  const site = useSiteOutlet();
  const keysQuery = useSiteKeysQuery(site.id);
  return (
    <SiteOverview
      site={site}
      releaseCard={<CurrentReleaseCard siteId={site.id} />}
      accessKeyCount={keysQuery.data?.length}
    />
  );
}

import { SiteDomains } from '@/features/sites';

import { useSiteOutlet } from './use-site-outlet';

export function SiteDomainsPage() {
  const site = useSiteOutlet();
  return <SiteDomains site={site} />;
}

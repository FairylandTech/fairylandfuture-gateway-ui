import { ReleasesPanel } from '@/features/releases';
import { hasStaticRule } from '@/features/sites';

import { useSiteOutlet } from './use-site-outlet';

export function SiteReleasesPage() {
  const site = useSiteOutlet();
  return (
    <ReleasesPanel
      siteId={site.id}
      hasStaticRule={hasStaticRule(site)}
      domainCount={site.domains.length}
    />
  );
}

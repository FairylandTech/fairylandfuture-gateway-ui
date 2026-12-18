import { SiteKeysPanel } from '@/features/site-keys';

import { useSiteOutlet } from './use-site-outlet';

export function SiteKeysPage() {
  const site = useSiteOutlet();
  const keyRequiredPaths = site.rules
    .filter((rule) => rule.type === 'PROXY' && rule.requireKey)
    .map((rule) => rule.path);
  return (
    <SiteKeysPanel
      siteId={site.id}
      keyRequiredPaths={keyRequiredPaths}
      exampleDomain={site.domains[0]}
    />
  );
}

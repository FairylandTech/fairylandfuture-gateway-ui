import { useKeyRequiredPaths } from '@/features/plugins';
import { SiteKeysPanel } from '@/features/site-keys';

import { useSiteOutlet } from './use-site-outlet';

export function SiteKeysPage() {
  const site = useSiteOutlet();
  // 访问密钥只用于转发规则
  const { paths, hasError } = useKeyRequiredPaths(
    site.id,
    site.rules.filter((rule) => rule.type === 'PROXY').map((rule) => rule.ruleId),
  );
  return (
    <SiteKeysPanel
      siteId={site.id}
      keyRequiredPaths={paths}
      hasPathsError={hasError}
      exampleDomain={site.domains[0]}
    />
  );
}

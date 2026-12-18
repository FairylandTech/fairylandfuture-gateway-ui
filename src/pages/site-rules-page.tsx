import { SiteRulesForm } from '@/features/sites';

import { useSiteOutlet } from './use-site-outlet';

export function SiteRulesPage() {
  const site = useSiteOutlet();
  // 换了站点时重新初始化表单
  return <SiteRulesForm key={site.id} site={site} />;
}

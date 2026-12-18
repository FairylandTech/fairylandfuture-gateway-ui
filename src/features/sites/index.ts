import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export { SITE_QUERY_KEYS, useSiteQuery, useSitesQuery } from './api/site-queries';
export { NewSiteForm } from './components/new-site-form';
export { SiteDomains } from './components/site-domains';
export { SiteHeader } from './components/site-header';
export { SiteOverview } from './components/site-overview';
export { SiteRulesForm } from './components/site-rules-form';
export { SiteSettings } from './components/site-settings';
export { SitesList } from './components/sites-list';
export { buildUpstreamUsage, hasStaticRule, type Site, type SiteRule } from './model/site';
export { indexSites, matchSite, type IndexedSite, type SiteMatch } from './model/site-filters';

export const SITES_LOCALES = { en, 'zh-CN': zhCN };

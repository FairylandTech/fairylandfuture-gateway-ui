import { hasAccessControl, type RuleType, type Site } from './site';

export type RuleTypeFilter = 'all' | RuleType;
export type AccessFilter = 'all' | 'with' | 'without';
export type SiteSort = 'name' | 'modified';

export interface SiteFilters {
  query: string;
  ruleType: RuleTypeFilter;
  access: AccessFilter;
  /** 所有者的用户名,null 表示全部 */
  owner: string | null;
  sort: SiteSort;
}

export const DEFAULT_SITE_FILTERS: SiteFilters = {
  query: '',
  ruleType: 'all',
  access: 'all',
  owner: null,
  sort: 'name',
};

/** 搜索用的索引。站点和域名可能很多,先把要比较的内容转成小写,输入时不再重复转换 */
export interface IndexedSite {
  site: Site;
  /** 名称和外部标识 */
  text: string;
  /** 小写的域名,顺序与 site.domains 相同 */
  domains: string[];
  hasAccessControl: boolean;
  ruleTypes: Set<RuleType>;
}

export function indexSites(sites: readonly Site[]): IndexedSite[] {
  return sites.map((site) => ({
    site,
    text: `${site.name}\n${site.externalRef ?? ''}`.toLowerCase(),
    domains: site.domains.map((domain) => domain.toLowerCase()),
    hasAccessControl: hasAccessControl(site),
    ruleTypes: new Set(site.rules.map((rule) => rule.type)),
  }));
}

export interface SiteMatch {
  site: Site;
  /** 按域名匹配到时,匹配到的域名(最多几个) */
  matchedDomains: string[];
  /** 匹配到的域名总数 */
  matchedDomainCount: number;
}

/** 搜索结果里每个站点最多列出的匹配域名 */
const MAX_LISTED_MATCHES = 3;

/**
 * 不区分大小写,按包含匹配名称、外部标识和域名。域名按接口返回的写法(punycode)匹配。
 * 一个站点有多个域名匹配时只出现一次。
 */
export function matchSite(indexed: IndexedSite, normalizedQuery: string): SiteMatch | null {
  if (normalizedQuery === '') {
    return { site: indexed.site, matchedDomains: [], matchedDomainCount: 0 };
  }
  const matchedDomains: string[] = [];
  let matchedDomainCount = 0;
  indexed.domains.forEach((domain, index) => {
    if (domain.includes(normalizedQuery)) {
      matchedDomainCount += 1;
      if (matchedDomains.length < MAX_LISTED_MATCHES) {
        matchedDomains.push(indexed.site.domains[index] ?? domain);
      }
    }
  });
  if (matchedDomainCount === 0 && !indexed.text.includes(normalizedQuery)) {
    return null;
  }
  return { site: indexed.site, matchedDomains, matchedDomainCount };
}

export function filterSites(index: readonly IndexedSite[], filters: SiteFilters): SiteMatch[] {
  const query = filters.query.trim().toLowerCase();
  const matches: SiteMatch[] = [];
  for (const indexed of index) {
    if (filters.ruleType !== 'all' && !indexed.ruleTypes.has(filters.ruleType)) {
      continue;
    }
    if (filters.access === 'with' && !indexed.hasAccessControl) {
      continue;
    }
    if (filters.access === 'without' && indexed.hasAccessControl) {
      continue;
    }
    if (filters.owner !== null && indexed.site.owner !== filters.owner) {
      continue;
    }
    const match = matchSite(indexed, query);
    if (match) {
      matches.push(match);
    }
  }
  return sortSiteMatches(matches, filters.sort);
}

const NAME_COLLATOR = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

export function sortSiteMatches(matches: SiteMatch[], sort: SiteSort): SiteMatch[] {
  return matches.sort((left, right) =>
    sort === 'modified'
      ? right.site.updatedAt.localeCompare(left.site.updatedAt)
      : NAME_COLLATOR.compare(left.site.name, right.site.name),
  );
}

export function isFiltered(filters: SiteFilters): boolean {
  return (
    filters.query.trim() !== '' ||
    filters.ruleType !== 'all' ||
    filters.access !== 'all' ||
    filters.owner !== null
  );
}

/** 地址里的查询参数 → 筛选条件。不认识的值按默认处理 */
export function parseSiteFilters(params: URLSearchParams): SiteFilters {
  const ruleType = params.get('type');
  const access = params.get('access');
  const sort = params.get('sort');
  return {
    query: params.get('q') ?? '',
    ruleType: ruleType === 'PROXY' || ruleType === 'STATIC' ? ruleType : 'all',
    access: access === 'with' || access === 'without' ? access : 'all',
    owner: params.get('owner'),
    sort: sort === 'modified' ? 'modified' : 'name',
  };
}

/** 筛选条件 → 地址里的查询参数。默认值不写进地址 */
export function serializeSiteFilters(filters: SiteFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.query !== '') {
    params.set('q', filters.query);
  }
  if (filters.ruleType !== 'all') {
    params.set('type', filters.ruleType);
  }
  if (filters.access !== 'all') {
    params.set('access', filters.access);
  }
  if (filters.owner !== null) {
    params.set('owner', filters.owner);
  }
  if (filters.sort !== 'name') {
    params.set('sort', filters.sort);
  }
  return params;
}

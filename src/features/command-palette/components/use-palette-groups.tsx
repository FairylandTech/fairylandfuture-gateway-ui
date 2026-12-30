import {
  BulbOutlined,
  CloudServerOutlined,
  GlobalOutlined,
  KeyOutlined,
  LogoutOutlined,
  PlusOutlined,
  SearchOutlined,
  TranslationOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';

import { useIsAdmin, useSignOut } from '@/features/auth';
import { buildSitePath, buildUserPath, ROUTE_PATHS } from '@/shared/config/route-paths';
import { CREATE_INTENT_STATE } from '@/shared/hooks/use-create-intent';
import { useDebouncedValue } from '@/shared/hooks/use-debounced-value';
import { switchLanguageInPath } from '@/shared/i18n/language';
import { useLanguage } from '@/shared/i18n/use-language';
import { useLocalizedNavigate } from '@/shared/i18n/use-localized-navigate';
import { useThemeMode } from '@/shared/theme/use-theme-mode';
import { useThemeStore } from '@/shared/theme/theme-store';

import { useSearchQuery } from '../api/search-queries';
import { matchByText, normalizeQuery } from '../model/palette-search';
import type { RecentVisit } from '../model/recent-visits';
import {
  isFoundByDomainOnly,
  isSearchable,
  type SiteSearchHit,
  type UserSearchHit,
} from '../model/search';
import { PALETTE_PAGES, type PalettePage } from './palette-pages';
import { readRecentVisits, recordRecentVisit } from './recent-visits-storage';
import { useRecentVisitObjects } from './use-recent-visit-objects';

/** 停止输入多久后才请求 */
const SEARCH_DELAY_MS = 200;

export interface PaletteEntry {
  /** 在整个列表里唯一 */
  key: string;
  icon: ReactNode;
  label: string;
  /** 右侧的补充说明 */
  detail?: string;
  onSelect: () => void;
}

export interface PaletteGroup {
  key: string;
  label: string;
  entries: PaletteEntry[];
}

export interface PaletteGroups {
  groups: PaletteGroup[];
  /** 站点、后端、用户还在搜索 */
  isLoading: boolean;
  hasError: boolean;
}

function withSearchQuery(path: string, query: string): string {
  return `${path}?${new URLSearchParams({ q: query }).toString()}`;
}

/**
 * 全局搜索的结果。站点、后端、用户由搜索接口查找,不加载完整的列表;页面和操作在前端匹配,立即显示。
 */
export function usePaletteGroups(query: string): PaletteGroups {
  const { t } = useTranslation(['command-palette', 'common']);
  const language = useLanguage();
  const isAdmin = useIsAdmin();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const navigateLocalized = useLocalizedNavigate();
  const location = useLocation();
  const themeMode = useThemeMode();
  const setThemePreference = useThemeStore((state) => state.setPreference);
  // 打开面板时读一次
  const [recentVisits] = useState(readRecentVisits);

  const normalizedQuery = normalizeQuery(query);
  const recentObjects = useRecentVisitObjects(recentVisits, normalizedQuery === '');
  const debouncedQuery = useDebouncedValue(normalizedQuery, SEARCH_DELAY_MS);
  const searchQuery = useSearchQuery(debouncedQuery);
  // 停顿期间结果还是上一个关键字的,不显示
  const isSettled = debouncedQuery === normalizedQuery;
  const results = isSettled ? searchQuery.data : undefined;

  const pages = PALETTE_PAGES.filter((page) => isAdmin || !page.isAdminOnly);

  const pageEntry = (page: PalettePage, detail?: string): PaletteEntry => ({
    key: `page:${page.key}`,
    icon: page.icon,
    label: t(`pages.${page.key}`),
    detail,
    onSelect: () => navigateLocalized(page.path),
  });

  const siteEntry = (
    site: { id: number; name: string },
    detail: string,
    /** 打开“域名与证书”并搜索这个域名 */
    domain?: string,
  ): PaletteEntry => ({
    key: `site:${String(site.id)}`,
    icon: <GlobalOutlined aria-hidden />,
    label: site.name,
    detail,
    onSelect: () =>
      navigateLocalized(
        domain !== undefined
          ? withSearchQuery(buildSitePath(site.id, 'domains'), domain)
          : buildSitePath(site.id),
      ),
  });

  const siteHitEntry = (hit: SiteSearchHit): PaletteEntry => {
    const { matchedDomain, matchedDomainCount } = hit;
    if (matchedDomain === null) {
      return siteEntry(hit, t('detail.domains', { count: hit.domainCount }));
    }
    return siteEntry(
      hit,
      matchedDomainCount > 1
        ? t('detail.moreDomains', { domain: matchedDomain, count: matchedDomainCount - 1 })
        : matchedDomain,
      isFoundByDomainOnly(hit, normalizedQuery) ? matchedDomain : undefined,
    );
  };

  const upstreamEntry = (upstream: {
    id: number;
    name: string;
    targets: string[];
  }): PaletteEntry => ({
    key: `upstream:${String(upstream.id)}`,
    icon: <CloudServerOutlined aria-hidden />,
    label: upstream.name,
    detail: upstream.targets.join(' · '),
    onSelect: () => {
      // 后端没有详情页,在这里记下访问
      recordRecentVisit({ kind: 'upstream', id: upstream.id });
      navigateLocalized(ROUTE_PATHS.upstreams);
    },
  });

  const userEntry = (user: UserSearchHit): PaletteEntry => ({
    key: `user:${String(user.id)}`,
    icon: <UserOutlined aria-hidden />,
    label: user.name,
    detail: user.isEnabled
      ? t(`detail.roles.${user.role}`)
      : `${t(`detail.roles.${user.role}`)} · ${t('detail.disabled')}`,
    onSelect: () => navigateLocalized(buildUserPath(user.id)),
  });

  const otherLanguage = language === 'en' ? 'zh-CN' : 'en';
  const actions: PaletteEntry[] = [
    {
      key: 'action:newSite',
      icon: <PlusOutlined aria-hidden />,
      label: t('actions.newSite'),
      onSelect: () => navigateLocalized(ROUTE_PATHS.newSite),
    },
    ...(isAdmin
      ? [
          {
            key: 'action:registerUpstream',
            icon: <PlusOutlined aria-hidden />,
            label: t('actions.registerUpstream'),
            onSelect: () =>
              navigateLocalized(ROUTE_PATHS.upstreams, { state: CREATE_INTENT_STATE }),
          },
        ]
      : []),
    {
      key: 'action:createApiKey',
      icon: <KeyOutlined aria-hidden />,
      label: t('actions.createApiKey'),
      onSelect: () => navigateLocalized(ROUTE_PATHS.apiKeys, { state: CREATE_INTENT_STATE }),
    },
    {
      key: 'action:theme',
      icon: <BulbOutlined aria-hidden />,
      label:
        themeMode === 'dark' ? t('common:theme.switchToLight') : t('common:theme.switchToDark'),
      onSelect: () => setThemePreference(themeMode === 'dark' ? 'light' : 'dark'),
    },
    {
      key: 'action:language',
      icon: <TranslationOutlined aria-hidden />,
      label: t('common:language.switchTo', { language: t(`common:language.${otherLanguage}`) }),
      // 切换语言就是替换地址的语言前缀,页面不变
      onSelect: () =>
        void navigate(
          switchLanguageInPath(
            `${location.pathname}${location.search}${location.hash}`,
            otherLanguage,
          ),
        ),
    },
    {
      key: 'action:signOut',
      icon: <LogoutOutlined aria-hidden />,
      label: t('actions.signOut'),
      onSelect: signOut,
    },
  ];

  const groups: PaletteGroup[] = [];
  const addGroup = (key: string, label: string, entries: PaletteEntry[]) => {
    if (entries.length > 0) {
      groups.push({
        key,
        label,
        entries: entries.map((entry) => ({ ...entry, key: `${key}/${entry.key}` })),
      });
    }
  };

  if (normalizedQuery === '') {
    addGroup('recent', t('groups.recent'), resolveRecentVisits(recentVisits));
    addGroup('actions', t('groups.actions'), actions);
  } else {
    addGroup(
      'pages',
      t('groups.pages'),
      matchByText(pages, (page) => t(`pages.${page.key}`), normalizedQuery).map((page) =>
        pageEntry(page),
      ),
    );

    if (results) {
      addGroup('sites', t('groups.sites'), [
        ...results.sites.items.map(siteHitEntry),
        ...showAllEntry('sites', ROUTE_PATHS.sites, results.sites.hasMore),
      ]);
      addGroup('upstreams', t('groups.upstreams'), [
        ...results.upstreams.items.map(upstreamEntry),
        ...showAllEntry('upstreams', ROUTE_PATHS.upstreams, results.upstreams.hasMore),
      ]);
      if (results.users) {
        addGroup('users', t('groups.users'), [
          ...results.users.items.map(userEntry),
          ...showAllEntry('users', ROUTE_PATHS.users, results.users.hasMore),
        ]);
      }
    }

    addGroup(
      'actions',
      t('groups.actions'),
      matchByText(actions, (action) => action.label, normalizedQuery),
    );
  }

  return {
    groups,
    isLoading: isSearchable(normalizedQuery) && (!isSettled || searchQuery.isPending),
    hasError: isSettled && searchQuery.isError,
  };

  /** 还有更多结果时,跳到对应的列表并带上关键字 */
  function showAllEntry(
    kind: 'sites' | 'upstreams' | 'users',
    path: string,
    hasMore: boolean,
  ): PaletteEntry[] {
    return hasMore
      ? [
          {
            key: `${kind}:all`,
            icon: <SearchOutlined aria-hidden />,
            label: t(`more.${kind}`),
            onSelect: () => navigateLocalized(withSearchQuery(path, query.trim())),
          },
        ]
      : [];
  }

  /** 最近访问只显示现在还能看到的 */
  function resolveRecentVisits(visits: readonly RecentVisit[]): PaletteEntry[] {
    const entries: PaletteEntry[] = [];
    for (const visit of visits) {
      if (visit.kind === 'page') {
        const page = pages.find((item) => item.key === visit.page);
        if (page) {
          entries.push(pageEntry(page, t('groups.pages')));
        }
      } else if (visit.kind === 'site') {
        const site = recentObjects.sites.get(visit.id);
        if (site) {
          const domainCount = t('detail.domains', { count: site.domains.length });
          const [firstDomain] = site.domains;
          entries.push(
            siteEntry(
              site,
              firstDomain === undefined ? domainCount : `${firstDomain} · ${domainCount}`,
            ),
          );
        }
      } else if (visit.kind === 'upstream') {
        const upstream = recentObjects.upstreams.get(visit.id);
        if (upstream) {
          entries.push(upstreamEntry(upstream));
        }
      } else {
        const user = recentObjects.users.get(visit.id);
        if (user) {
          entries.push(userEntry(user));
        }
      }
    }
    return entries;
  }
}

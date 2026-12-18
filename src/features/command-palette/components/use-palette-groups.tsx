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
import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';

import { useIsAdmin, useSignOut } from '@/features/auth';
import { indexSites, matchSite, useSitesQuery, type Site, type SiteMatch } from '@/features/sites';
import { useUpstreamsQuery, type Upstream } from '@/features/upstreams';
import { useUsersQuery, type User } from '@/features/users';
import { buildSitePath, buildUserPath, ROUTE_PATHS } from '@/shared/config/route-paths';
import { CREATE_INTENT_STATE } from '@/shared/hooks/use-create-intent';
import { switchLanguageInPath } from '@/shared/i18n/language';
import { useLanguage } from '@/shared/i18n/use-language';
import { useLocalizedNavigate } from '@/shared/i18n/use-localized-navigate';
import { useThemeMode } from '@/shared/theme/use-theme-mode';
import { useThemeStore } from '@/shared/theme/theme-store';

import { matchByText, normalizeQuery } from '../model/palette-search';
import type { RecentVisit } from '../model/recent-visits';
import { PALETTE_PAGES, type PalettePage } from './palette-pages';
import { readRecentVisits, recordRecentVisit } from './recent-visits-storage';

/** 每组最多显示的条数,其余的继续输入来缩小范围 */
const MAX_SITES = 8;
const MAX_UPSTREAMS = 5;
const MAX_USERS = 5;

export interface PaletteEntry {
  /** 在整个列表里唯一 */
  key: string;
  icon: ReactNode;
  label: string;
  /** 右侧的补充说明 */
  detail?: string;
  /** 只是提示,不能选择 */
  isHint?: boolean;
  onSelect?: () => void;
}

export interface PaletteGroup {
  key: string;
  label: string;
  entries: PaletteEntry[];
}

export interface PaletteGroups {
  groups: PaletteGroup[];
  /** 站点、后端、用户还在加载 */
  isLoading: boolean;
  /** 有一项加载失败 */
  hasError: boolean;
}

/**
 * 全局搜索的结果。后端没有搜索接口,站点、后端、用户(管理员)都在前端搜索,
 * 与列表页共用查询缓存;面板第一次打开时才加载。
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
  const sitesQuery = useSitesQuery();
  const upstreamsQuery = useUpstreamsQuery();
  const usersQuery = useUsersQuery({ isEnabled: isAdmin });
  // 打开面板时读一次
  const [recentVisits] = useState(readRecentVisits);

  const sites = sitesQuery.data;
  const upstreams = upstreamsQuery.data;
  const users = isAdmin ? usersQuery.data : undefined;
  // 站点和域名可能很多,先建好小写的索引,输入时不再重复转换
  const siteIndex = useMemo(() => indexSites(sites ?? []), [sites]);
  const normalizedQuery = normalizeQuery(query);
  // 只在搜索词或站点变化时重新匹配;上下键选择时不重复计算
  const siteMatches = useMemo(() => {
    const items: { match: SiteMatch; isNameMatch: boolean }[] = [];
    let total = 0;
    if (normalizedQuery !== '') {
      for (const indexed of siteIndex) {
        const match = matchSite(indexed, normalizedQuery);
        if (match) {
          total += 1;
          if (items.length < MAX_SITES) {
            items.push({ match, isNameMatch: indexed.text.includes(normalizedQuery) });
          }
        }
      }
    }
    return { items, total };
  }, [siteIndex, normalizedQuery]);

  const pages = PALETTE_PAGES.filter((page) => isAdmin || !page.isAdminOnly);

  const pageEntry = (page: PalettePage, detail?: string): PaletteEntry => ({
    key: `page:${page.key}`,
    icon: page.icon,
    label: t(`pages.${page.key}`),
    detail,
    onSelect: () => navigateLocalized(page.path),
  });

  const siteEntry = (site: Site, matchedDomain?: string, matchedCount = 0): PaletteEntry => {
    const [firstDomain] = site.domains;
    const domainCount = t('detail.domains', { count: site.domains.length });
    return {
      key: `site:${String(site.id)}`,
      icon: <GlobalOutlined aria-hidden />,
      label: site.name,
      detail:
        matchedDomain !== undefined
          ? matchedCount > 1
            ? t('detail.moreDomains', { domain: matchedDomain, count: matchedCount - 1 })
            : matchedDomain
          : firstDomain !== undefined
            ? `${firstDomain} · ${domainCount}`
            : domainCount,
      // 按域名找到的,直接打开“域名与证书”并搜索这个域名
      onSelect: () =>
        navigateLocalized(
          matchedDomain !== undefined
            ? `${buildSitePath(site.id, 'domains')}?${new URLSearchParams({ q: matchedDomain }).toString()}`
            : buildSitePath(site.id),
        ),
    };
  };

  const upstreamEntry = (upstream: Upstream): PaletteEntry => ({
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

  const userEntry = (user: User): PaletteEntry => ({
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
      matchByText(
        pages,
        (page) => [t(`pages.${page.key}`)],
        normalizedQuery,
        pages.length,
      ).items.map((page) => pageEntry(page)),
    );

    const siteEntries: PaletteEntry[] = siteMatches.items.map(({ match, isNameMatch }) =>
      isNameMatch
        ? siteEntry(match.site)
        : siteEntry(match.site, match.matchedDomains[0], match.matchedDomainCount),
    );
    const siteTotal = siteMatches.total;
    if (siteTotal > MAX_SITES) {
      siteEntries.push({
        key: 'site:all',
        icon: <SearchOutlined aria-hidden />,
        label: t('more.allSites', { count: siteTotal }),
        onSelect: () =>
          navigateLocalized(
            `${ROUTE_PATHS.sites}?${new URLSearchParams({ q: query.trim() }).toString()}`,
          ),
      });
    }
    addGroup('sites', t('groups.sites'), siteEntries);

    const upstreamMatches = matchByText(
      upstreams ?? [],
      (upstream) => [upstream.name, ...upstream.targets],
      normalizedQuery,
      MAX_UPSTREAMS,
    );
    addGroup('upstreams', t('groups.upstreams'), [
      ...upstreamMatches.items.map(upstreamEntry),
      ...moreHint('upstream', upstreamMatches.total - upstreamMatches.items.length),
    ]);

    if (users) {
      const userMatches = matchByText(users, (user) => [user.name], normalizedQuery, MAX_USERS);
      addGroup('users', t('groups.users'), [
        ...userMatches.items.map(userEntry),
        ...moreHint('user', userMatches.total - userMatches.items.length),
      ]);
    }

    addGroup(
      'actions',
      t('groups.actions'),
      matchByText(actions, (action) => [action.label], normalizedQuery, actions.length).items,
    );
  }

  return {
    groups,
    isLoading:
      sitesQuery.isPending || upstreamsQuery.isPending || (isAdmin && usersQuery.isPending),
    hasError: sitesQuery.isError || upstreamsQuery.isError || (isAdmin && usersQuery.isError),
  };

  function moreHint(kind: string, count: number): PaletteEntry[] {
    return count > 0
      ? [
          {
            key: `${kind}:more`,
            icon: <SearchOutlined aria-hidden />,
            label: t('more.keepTyping', { count }),
            isHint: true,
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
        const site = sites?.find((item) => item.id === visit.id);
        if (site) {
          entries.push(siteEntry(site));
        }
      } else if (visit.kind === 'upstream') {
        const upstream = upstreams?.find((item) => item.id === visit.id);
        if (upstream) {
          entries.push(upstreamEntry(upstream));
        }
      } else {
        const user = users?.find((item) => item.id === visit.id);
        if (user) {
          entries.push(userEntry(user));
        }
      }
    }
    return entries;
  }
}

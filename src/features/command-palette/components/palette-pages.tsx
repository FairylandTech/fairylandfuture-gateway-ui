import {
  AuditOutlined,
  BuildOutlined,
  CloudServerOutlined,
  DashboardOutlined,
  GlobalOutlined,
  KeyOutlined,
  MonitorOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';

import { FEATURE_FLAGS } from '@/shared/config/feature-flags';
import { ROUTE_PATHS } from '@/shared/config/route-paths';

import type { RecentVisit } from '../model/recent-visits';

export type PalettePageKey =
  'overview' | 'sites' | 'upstreams' | 'apiKeys' | 'users' | 'auditLogs' | 'plugins' | 'system';

export interface PalettePage {
  key: PalettePageKey;
  path: string;
  icon: ReactNode;
  isAdminOnly: boolean;
}

/** 可以搜索的页面,顺序与导航相同。插件页受功能开关控制 */
export const PALETTE_PAGES: readonly PalettePage[] = [
  {
    key: 'overview',
    path: ROUTE_PATHS.overview,
    icon: <DashboardOutlined aria-hidden />,
    isAdminOnly: false,
  },
  {
    key: 'sites',
    path: ROUTE_PATHS.sites,
    icon: <GlobalOutlined aria-hidden />,
    isAdminOnly: false,
  },
  {
    key: 'upstreams',
    path: ROUTE_PATHS.upstreams,
    icon: <CloudServerOutlined aria-hidden />,
    isAdminOnly: false,
  },
  {
    key: 'apiKeys',
    path: ROUTE_PATHS.apiKeys,
    icon: <KeyOutlined aria-hidden />,
    isAdminOnly: false,
  },
  { key: 'users', path: ROUTE_PATHS.users, icon: <TeamOutlined aria-hidden />, isAdminOnly: true },
  {
    key: 'auditLogs',
    path: ROUTE_PATHS.auditLogs,
    icon: <AuditOutlined aria-hidden />,
    isAdminOnly: true,
  },
  ...(FEATURE_FLAGS.plugins
    ? [
        {
          key: 'plugins',
          path: ROUTE_PATHS.plugins,
          icon: <BuildOutlined aria-hidden />,
          isAdminOnly: true,
        } satisfies PalettePage,
      ]
    : []),
  {
    key: 'system',
    path: ROUTE_PATHS.system,
    icon: <MonitorOutlined aria-hidden />,
    isAdminOnly: true,
  },
];

const SITE_PATH = /^\/sites\/(\d+)(?:\/|$)/;
const USER_PATH = /^\/users\/(\d+)$/;

/**
 * 打开的页面算作哪一次访问。path 不带语言前缀。总览、新建站点这类不记。
 */
export function getVisitFromPath(path: string): RecentVisit | null {
  const site = SITE_PATH.exec(path);
  if (site?.[1] !== undefined) {
    return { kind: 'site', id: Number(site[1]) };
  }
  const user = USER_PATH.exec(path);
  if (user?.[1] !== undefined) {
    return { kind: 'user', id: Number(user[1]) };
  }
  const page = PALETTE_PAGES.find((item) => item.path === path && item.key !== 'overview');
  return page ? { kind: 'page', page: page.key } : null;
}

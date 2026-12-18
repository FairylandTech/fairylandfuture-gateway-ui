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
import { Tag, type MenuProps } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import { useIsAdmin } from '@/features/auth';
import { FEATURE_FLAGS } from '@/shared/config/feature-flags';
import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { stripLanguagePrefix } from '@/shared/i18n/language';
import { LocalizedLink } from '@/shared/i18n/localized-link';

type MenuItem = NonNullable<MenuProps['items']>[number];

interface NavEntry {
  key: string;
  path: string;
  icon: ReactNode;
  label: ReactNode;
}

function toMenuItem({ key, path, icon, label }: NavEntry): MenuItem {
  return { key, icon, label: <LocalizedLink to={path}>{label}</LocalizedLink> };
}

/** 当前地址对应的导航项 */
function getSelectedKey(pathname: string): string {
  const path = stripLanguagePrefix(pathname);
  const entries: [string, string][] = [
    [ROUTE_PATHS.sites, 'sites'],
    [ROUTE_PATHS.upstreams, 'upstreams'],
    [ROUTE_PATHS.apiKeys, 'apiKeys'],
    [ROUTE_PATHS.users, 'users'],
    [ROUTE_PATHS.auditLogs, 'auditLogs'],
    [ROUTE_PATHS.plugins, 'plugins'],
    [ROUTE_PATHS.system, 'system'],
  ];
  const match = entries.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
  return match ? match[1] : path === '/' ? 'overview' : '';
}

export interface NavItems {
  items: MenuItem[];
  selectedKey: string;
}

/** 左侧导航。普通用户看不到管理员的分组 */
export function useNavItems(): NavItems {
  const { t } = useTranslation('app');
  const isAdmin = useIsAdmin();
  const { pathname } = useLocation();

  const items: MenuItem[] = [
    toMenuItem({
      key: 'overview',
      path: ROUTE_PATHS.overview,
      icon: <DashboardOutlined aria-hidden />,
      label: t('pages.overview'),
    }),
    toMenuItem({
      key: 'sites',
      path: ROUTE_PATHS.sites,
      icon: <GlobalOutlined aria-hidden />,
      label: t('pages.sites'),
    }),
    toMenuItem({
      key: 'upstreams',
      path: ROUTE_PATHS.upstreams,
      icon: <CloudServerOutlined aria-hidden />,
      label: t('pages.upstreams'),
    }),
    toMenuItem({
      key: 'apiKeys',
      path: ROUTE_PATHS.apiKeys,
      icon: <KeyOutlined aria-hidden />,
      label: t('pages.apiKeys'),
    }),
  ];

  if (isAdmin) {
    const adminItems: MenuItem[] = [
      toMenuItem({
        key: 'users',
        path: ROUTE_PATHS.users,
        icon: <TeamOutlined aria-hidden />,
        label: t('pages.users'),
      }),
      toMenuItem({
        key: 'auditLogs',
        path: ROUTE_PATHS.auditLogs,
        icon: <AuditOutlined aria-hidden />,
        label: t('pages.auditLogs'),
      }),
    ];
    if (FEATURE_FLAGS.plugins) {
      adminItems.push(
        toMenuItem({
          key: 'plugins',
          path: ROUTE_PATHS.plugins,
          icon: <BuildOutlined aria-hidden />,
          label: (
            <>
              {t('pages.plugins')} <Tag variant="outlined">{t('nav.soon')}</Tag>
            </>
          ),
        }),
      );
    }
    adminItems.push(
      toMenuItem({
        key: 'system',
        path: ROUTE_PATHS.system,
        icon: <MonitorOutlined aria-hidden />,
        label: t('pages.system'),
      }),
    );
    items.push({
      type: 'group',
      key: 'administration',
      label: t('nav.administration'),
      children: adminItems,
    });
  }

  return { items, selectedKey: getSelectedKey(pathname) };
}

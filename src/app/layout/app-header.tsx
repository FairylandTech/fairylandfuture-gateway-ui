import { ExportOutlined, MenuOutlined } from '@ant-design/icons';
import { Button, Flex, Grid, Layout } from 'antd';
import { useTranslation } from 'react-i18next';

import { useIsAdmin, UserMenu } from '@/features/auth';
import { CommandPaletteLauncher } from '@/features/command-palette';
import { SystemHealthIndicator } from '@/features/system';
import { API_DOCS_URL } from '@/shared/config/app-constants';
import { LanguageSwitch } from '@/shared/ui/language-switch';
import { ThemeSwitch } from '@/shared/ui/theme-switch';

import { AppBreadcrumbs } from './app-breadcrumbs';
import styles from './app-header.module.css';

export interface AppHeaderProps {
  /** 宽度小于 992 时显示菜单按钮,打开导航抽屉 */
  onOpenNavigation?: () => void;
}

export function AppHeader({ onOpenNavigation }: AppHeaderProps) {
  const { t } = useTranslation('app');
  const isAdmin = useIsAdmin();
  const screens = Grid.useBreakpoint();
  const isWide = screens.lg !== false;
  return (
    <Layout.Header className={styles.appHeader}>
      <Flex align="center" gap={8} className={styles.start}>
        {onOpenNavigation ? (
          <Button
            type="text"
            icon={<MenuOutlined aria-hidden />}
            aria-label={t('nav.openMenu')}
            onClick={onOpenNavigation}
          />
        ) : null}
        <AppBreadcrumbs />
      </Flex>
      <Flex align="center" gap={4}>
        <CommandPaletteLauncher isCompact={!isWide} />
        {isAdmin ? <SystemHealthIndicator /> : null}
        {isWide ? (
          <Button
            type="text"
            href={API_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            icon={<ExportOutlined aria-hidden />}
            iconPlacement="end"
            aria-label={t('header.apiDocsLabel')}
          >
            {t('header.apiDocs')}
          </Button>
        ) : null}
        <LanguageSwitch isCompact={!isWide} />
        <ThemeSwitch />
        <UserMenu />
      </Flex>
    </Layout.Header>
  );
}

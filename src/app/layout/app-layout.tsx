import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons';
import { Button, Drawer, Grid, Layout } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';

import { useRecordRecentVisit } from '@/features/command-palette';

import { AppBrand } from './app-brand';
import { AppHeader } from './app-header';
import styles from './app-layout.module.css';
import { AppNavigation } from './app-navigation';

const SIDER_WIDTH = 232;
const SIDER_COLLAPSED_WIDTH = 64;
/** 窄屏的导航抽屉:要放下标志、文字标志和关闭按钮 */
const DRAWER_WIDTH = 280;

/** 登录后的整体框架:左侧导航(可以收起,宽度小于 992 时改为抽屉)、顶栏、内容 */
export function AppLayout() {
  const { t } = useTranslation('app');
  const screens = Grid.useBreakpoint();
  const isWide = screens.lg !== false;
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  useRecordRecentVisit();

  return (
    <Layout className={styles.appLayout}>
      {/* 键盘用户跳过导航和顶栏。用按钮式的处理,不改动地址 */}
      <a
        href="#main-content"
        className={styles.skipLink}
        onClick={(event) => {
          event.preventDefault();
          document.getElementById('main-content')?.focus();
        }}
      >
        {t('nav.skipToContent')}
      </a>
      {isWide ? (
        <Layout.Sider
          width={SIDER_WIDTH}
          collapsedWidth={SIDER_COLLAPSED_WIDTH}
          collapsed={isCollapsed}
          trigger={null}
          className={styles.sider}
        >
          <div className={styles.siderInner}>
            <div className={isCollapsed ? styles.brandCollapsed : styles.brand}>
              <AppBrand isCompact={isCollapsed} />
            </div>
            <div className={styles.navigation}>
              <AppNavigation isCollapsed={isCollapsed} />
            </div>
            <div className={styles.siderFooter}>
              <Button
                type="text"
                icon={
                  isCollapsed ? (
                    <MenuUnfoldOutlined aria-hidden />
                  ) : (
                    <MenuFoldOutlined aria-hidden />
                  )
                }
                aria-label={isCollapsed ? t('nav.expand') : t('nav.collapse')}
                aria-expanded={!isCollapsed}
                onClick={() => setIsCollapsed((value) => !value)}
              />
            </div>
          </div>
        </Layout.Sider>
      ) : (
        <Drawer
          placement="left"
          open={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          size={DRAWER_WIDTH}
          title={<AppBrand />}
          closable={{ 'aria-label': t('nav.closeMenu') }}
          styles={{ body: { padding: 0 } }}
        >
          <AppNavigation onNavigate={() => setIsDrawerOpen(false)} />
        </Drawer>
      )}
      <Layout>
        <AppHeader onOpenNavigation={isWide ? undefined : () => setIsDrawerOpen(true)} />
        {/* Layout.Content 渲染成 <main> */}
        <Layout.Content id="main-content" tabIndex={-1} className={styles.content}>
          <Outlet />
        </Layout.Content>
      </Layout>
    </Layout>
  );
}

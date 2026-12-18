import { LoadingOutlined } from '@ant-design/icons';
import { App as AntApp, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import { Outlet } from 'react-router';

import { SessionGate } from '@/features/auth';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import type { Language } from '@/shared/i18n/language';
import { useLanguage } from '@/shared/i18n/use-language';
import { getThemeConfig } from '@/shared/theme/theme-config';
import { useDocumentTheme } from '@/shared/theme/use-document-theme';
import { useThemeMode } from '@/shared/theme/use-theme-mode';

import styles from './app-shell.module.css';
import { DocumentTitle } from './document-title';
import { LanguageSync } from './language-sync';

const BUTTON_CONFIG = {
  // 默认会在两个汉字的按钮文字中间加空格,读屏软件会读成两个字
  autoInsertSpace: false,
  // 指定加载图标后按钮直接显示和移除它。默认的图标带离场动画,动画结束的事件丢失时
  // 隐藏的图标会一直留在按钮里,读屏软件读出“loading 登录”
  loadingIcon: <LoadingOutlined aria-hidden />,
};

const ANTD_LOCALES = {
  en: enUS,
  'zh-CN': zhCN,
} satisfies Record<Language, unknown>;

/**
 * 所有页面的最外层:主题、Ant Design 的语言、页面标题,以及打开页面时的会话验证。
 * 放在路由里面,才能由地址决定语言。
 */
export function AppShell() {
  const language = useLanguage();
  const mode = useThemeMode();
  const isReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  useDocumentTheme(mode);
  const themeConfig = getThemeConfig(mode);
  return (
    <ConfigProvider
      // 系统开启“减少动态效果”时关闭 Ant Design 的动画
      theme={{ ...themeConfig, token: { ...themeConfig.token, motion: !isReducedMotion } }}
      locale={ANTD_LOCALES[language]}
      button={BUTTON_CONFIG}
    >
      <AntApp className={styles.appShell}>
        <LanguageSync language={language} />
        <DocumentTitle />
        <SessionGate>
          <Outlet />
        </SessionGate>
      </AntApp>
    </ConfigProvider>
  );
}

import { App as AntApp, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import zhCN from 'antd/locale/zh_CN';
import { Outlet } from 'react-router';

import { SessionGate } from '@/features/auth';
import type { Language } from '@/shared/i18n/language';
import { useLanguage } from '@/shared/i18n/use-language';
import { getThemeConfig } from '@/shared/theme/theme-config';
import { useDocumentTheme } from '@/shared/theme/use-document-theme';
import { useThemeMode } from '@/shared/theme/use-theme-mode';

import styles from './app-shell.module.css';
import { DocumentTitle } from './document-title';
import { LanguageSync } from './language-sync';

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
  useDocumentTheme(mode);
  return (
    <ConfigProvider
      theme={getThemeConfig(mode)}
      locale={ANTD_LOCALES[language]}
      // 默认会在两个汉字的按钮文字中间加空格,读屏软件会读成两个字
      button={{ autoInsertSpace: false }}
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

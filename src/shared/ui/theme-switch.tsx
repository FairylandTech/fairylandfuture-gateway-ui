import { DesktopOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons';
import { Button, Dropdown, Segmented, Tooltip } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { THEME_PREFERENCES, type ThemePreference } from '@/shared/theme/theme-preference';
import { useThemeStore } from '@/shared/theme/theme-store';
import { useThemeMode } from '@/shared/theme/use-theme-mode';

const PREFERENCE_ICONS: Record<ThemePreference, ReactNode> = {
  light: <SunOutlined aria-hidden />,
  dark: <MoonOutlined aria-hidden />,
  system: <DesktopOutlined aria-hidden />,
};

export interface ThemeSwitchProps {
  /** 顶栏用图标按钮加菜单,登录页用分段控件 */
  variant?: 'menu' | 'segmented';
}

/** 亮色、暗色、跟随系统。选择保存在浏览器里 */
export function ThemeSwitch({ variant = 'menu' }: ThemeSwitchProps) {
  const { t } = useTranslation();
  const preference = useThemeStore((state) => state.preference);
  const setPreference = useThemeStore((state) => state.setPreference);
  const mode = useThemeMode();

  if (variant === 'segmented') {
    return (
      <Segmented<ThemePreference>
        aria-label={t('theme.label')}
        value={preference}
        options={THEME_PREFERENCES.map((value) => ({
          value,
          icon: PREFERENCE_ICONS[value],
          label: t(`theme.${value}`),
        }))}
        onChange={setPreference}
      />
    );
  }

  return (
    <Dropdown
      trigger={['click']}
      menu={{
        selectable: true,
        selectedKeys: [preference],
        items: THEME_PREFERENCES.map((value) => ({
          key: value,
          icon: PREFERENCE_ICONS[value],
          label: t(`theme.${value}`),
        })),
        onClick: ({ key }) => setPreference(key as ThemePreference),
      }}
    >
      <Tooltip title={t('theme.label')}>
        <Button
          type="text"
          icon={mode === 'dark' ? <MoonOutlined aria-hidden /> : <SunOutlined aria-hidden />}
          aria-label={t('theme.label')}
        />
      </Tooltip>
    </Dropdown>
  );
}

import { theme } from 'antd';

import { getThemeConfig, getThemeExtraColors, type ThemeExtraColors } from './theme-config';
import { useThemeMode } from './use-theme-mode';

export interface ThemeExtras extends ThemeExtraColors {
  /** 主按钮上的文字颜色。标志的线条用它,暗色下才是深色 */
  primaryText: string;
}

/** 主题变量之外、在组件里要用到的颜色 */
export function useThemeExtras(): ThemeExtras {
  const mode = useThemeMode();
  const { token } = theme.useToken();
  const buttonTokens = getThemeConfig(mode).components?.Button;
  return {
    ...getThemeExtraColors(mode),
    primaryText: buttonTokens?.primaryColor ?? token.colorTextLightSolid,
  };
}

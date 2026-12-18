import { theme, type ThemeConfig } from 'antd';

import type { ThemeMode } from './theme-preference';
import extraTokens from './tokens/extra.json';
import darkTokens from './tokens/iris.dark.json';
import lightTokens from './tokens/iris.light.json';

/**
 * 主题变量集中在这里,来自设计稿的 B · Iris 方案。换配色时只改 tokens/ 里的三份 JSON。
 * 各语义色的 Bg 和 Border 是手工指定的,不要删掉让算法推导。
 */
const TOKENS: Record<ThemeMode, ThemeConfig> = {
  light: { ...lightTokens, algorithm: theme.defaultAlgorithm },
  dark: { ...darkTokens, algorithm: theme.darkAlgorithm },
};

export function getThemeConfig(mode: ThemeMode): ThemeConfig {
  return TOKENS[mode];
}

export interface ThemeExtraColors {
  /** “已过期”“无法连接”两个实心标签的底色,不在 Ant Design 的变量里 */
  errorSolid: string;
  errorSolidText: string;
}

export function getThemeExtraColors(mode: ThemeMode): ThemeExtraColors {
  return {
    errorSolid: extraTokens[mode].colorErrorSolid,
    errorSolidText: extraTokens[mode].colorErrorSolidText,
  };
}

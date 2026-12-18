import { theme } from 'antd';

import { useThemeExtras } from '@/shared/theme/use-theme-extras';

export interface LogoMarkProps {
  size?: number;
}

/**
 * 标志图形:圆角方块里一道门和一颗星。底色用主色,线条用主按钮的文字颜色,暗色下也正确。
 * 装饰性图形,旁边总有文字标志,所以对读屏软件隐藏。
 */
export function LogoMark({ size = 28 }: LogoMarkProps) {
  const { token } = theme.useToken();
  const { primaryText } = useThemeExtras();
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill={token.colorPrimary} />
      <path
        d="M9.5 25V15.5a6.5 6.5 0 0 1 13 0V25"
        fill="none"
        stroke={primaryText}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M16 14.2l1.1 2.5 2.5 1.1-2.5 1.1-1.1 2.5-1.1-2.5-2.5-1.1 2.5-1.1z"
        fill={primaryText}
      />
    </svg>
  );
}

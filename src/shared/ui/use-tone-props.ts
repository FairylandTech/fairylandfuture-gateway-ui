import { theme, type TagProps } from 'antd';

import { useThemeExtras } from '@/shared/theme/use-theme-extras';

import type { StatusTagTone } from './status-tag-presets';

/** 把状态标签的颜色转换成 Tag 的属性 */
export function useToneProps(tone: StatusTagTone): Pick<TagProps, 'color' | 'variant' | 'style'> {
  const { token } = theme.useToken();
  const extras = useThemeExtras();
  switch (tone) {
    case 'primarySoft':
      // 不能把色值传给 color:它按固定亮度计算底色,暗色下不对
      return {
        variant: 'outlined',
        style: {
          background: token.colorPrimaryBg,
          borderColor: token.colorPrimaryBorder,
          color: token.colorPrimary,
        },
      };
    case 'errorSolid':
      return { variant: 'solid', color: extras.errorSolid };
    default:
      return { variant: 'outlined', color: tone };
  }
}

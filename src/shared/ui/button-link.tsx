import { Button, type ButtonProps } from 'antd';
import type { MouseEvent } from 'react';
import { useNavigate } from 'react-router';

import { useLocalizedPath } from '@/shared/i18n/use-localized-path';

export interface ButtonLinkProps extends Omit<ButtonProps, 'href' | 'onClick'> {
  /** 不带语言前缀的站内路径 */
  to: string;
  /** 跳转时带上的状态,例如直接打开“新建”的对话框 */
  state?: unknown;
}

/**
 * 外观是按钮的站内链接。渲染成 <a>,可以在新标签页打开;普通点击时由路由切换页面,不刷新。
 */
export function ButtonLink({ to, state, ...props }: ButtonLinkProps) {
  const navigate = useNavigate();
  const localize = useLocalizedPath();
  const href = localize(to);
  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    void navigate(href, { state });
  };
  return <Button {...props} href={href} onClick={handleClick} />;
}

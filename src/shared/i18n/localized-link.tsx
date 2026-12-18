import { forwardRef } from 'react';
import { Link, type LinkProps } from 'react-router';

import { useLocalizedPath } from './use-localized-path';

export interface LocalizedLinkProps extends Omit<LinkProps, 'to'> {
  /** 不带语言前缀的站内路径,可以带查询参数 */
  to: string;
}

/** 站内链接。自动加上当前语言的前缀 */
export const LocalizedLink = forwardRef<HTMLAnchorElement, LocalizedLinkProps>(
  function LocalizedLink({ to, ...props }, ref) {
    const localize = useLocalizedPath();
    return <Link ref={ref} to={localize(to)} {...props} />;
  },
);

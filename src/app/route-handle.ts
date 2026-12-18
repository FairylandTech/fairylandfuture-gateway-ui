import { useMatches } from 'react-router';

import type appLocale from './locales/en.json';

export type PageTitleKey = keyof typeof appLocale.pages;

export interface BreadcrumbItem {
  titleKey: PageTitleKey;
  /** 不带语言前缀的路径。没有时只显示文字,例如“系统管理” */
  path?: string;
}

/** 路由的附加信息:页面标题,以及它上面几级的面包屑 */
export interface RouteHandle {
  titleKey: PageTitleKey;
  parents?: BreadcrumbItem[];
  /** 详情页:面包屑在上级和当前页之间显示对象的名称,例如站点名称 */
  hasDetail?: boolean;
  /** 对象的名称就是当前页,不再显示路由的标题,例如用户详情只显示用户名 */
  isDetailTitle?: boolean;
}

function isRouteHandle(value: unknown): value is RouteHandle {
  return typeof value === 'object' && value !== null && 'titleKey' in value;
}

/** 最深一级带标题的路由 */
export function useCurrentRouteHandle(): RouteHandle | undefined {
  const matches = useMatches();
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const handle = matches[index]?.handle;
    if (isRouteHandle(handle)) {
      return handle;
    }
  }
  return undefined;
}

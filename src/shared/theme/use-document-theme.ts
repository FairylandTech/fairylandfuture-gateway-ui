import { useEffect } from 'react';

import type { ThemeMode } from './theme-preference';

/** 与 public/boot.js 一样,把主题写到 <html> 上,浏览器自带的控件和滚动条跟着变色 */
export function useDocumentTheme(mode: ThemeMode): void {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = mode;
    root.style.colorScheme = mode;
  }, [mode]);
}

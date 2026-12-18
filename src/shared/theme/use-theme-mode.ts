import { useSyncExternalStore } from 'react';

import { resolveThemeMode, type ThemeMode } from './theme-preference';
import { useThemeStore } from './theme-store';

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeToSystemTheme(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') {
    return () => undefined;
  }
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function getSystemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches;
}

/** 实际使用的亮色或暗色。选择“跟随系统”时随系统设置变化 */
export function useThemeMode(): ThemeMode {
  const preference = useThemeStore((state) => state.preference);
  const isSystemDark = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemPrefersDark,
    () => false,
  );
  return resolveThemeMode(preference, isSystemDark);
}

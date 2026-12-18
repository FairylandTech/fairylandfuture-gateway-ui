export type ThemePreference = 'light' | 'dark' | 'system';

export type ThemeMode = 'light' | 'dark';

/** public/boot.js 在第一次绘制前读取同一个 key,修改时两处一起改 */
export const THEME_STORAGE_KEY = 'fairyland-gateway:theme';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system'];

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

export function readThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

export function writeThemePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // 浏览器禁用了存储时只在当前页面生效
  }
}

export function resolveThemeMode(preference: ThemePreference, isSystemDark: boolean): ThemeMode {
  if (preference === 'system') {
    return isSystemDark ? 'dark' : 'light';
  }
  return preference;
}

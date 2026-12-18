import { create } from 'zustand';

import {
  readThemePreference,
  THEME_STORAGE_KEY,
  writeThemePreference,
  isThemePreference,
  type ThemePreference,
} from './theme-preference';

interface ThemeState {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  preference: readThemePreference(),
  setPreference: (preference) => {
    writeThemePreference(preference);
    set({ preference });
  },
}));

// 其他标签页改了主题时跟着改
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_STORAGE_KEY && isThemePreference(event.newValue)) {
      useThemeStore.setState({ preference: event.newValue });
    }
  });
}

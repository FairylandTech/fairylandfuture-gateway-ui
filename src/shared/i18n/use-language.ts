import { useLocation } from 'react-router';

import { getLanguageFromPath, type Language } from './language';

/** 当前语言,由地址的前缀决定 */
export function useLanguage(): Language {
  const { pathname } = useLocation();
  return getLanguageFromPath(pathname);
}

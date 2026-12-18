import { useCallback } from 'react';

import { addLanguagePrefix } from './language';
import { useLanguage } from './use-language';

/** 返回一个给站内路径加上当前语言前缀的函数 */
export function useLocalizedPath(): (path: string) => string {
  const language = useLanguage();
  return useCallback((path: string) => addLanguagePrefix(path, language), [language]);
}

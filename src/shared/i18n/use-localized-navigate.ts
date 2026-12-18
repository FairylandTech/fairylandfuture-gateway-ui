import { useCallback } from 'react';
import { useNavigate, type NavigateOptions } from 'react-router';

import { useLocalizedPath } from './use-localized-path';

/** 与 useNavigate 相同,路径不带语言前缀,自动加上当前语言的前缀 */
export function useLocalizedNavigate(): (path: string, options?: NavigateOptions) => void {
  const navigate = useNavigate();
  const localize = useLocalizedPath();
  return useCallback(
    (path: string, options?: NavigateOptions) => {
      void navigate(localize(path), options);
    },
    [navigate, localize],
  );
}

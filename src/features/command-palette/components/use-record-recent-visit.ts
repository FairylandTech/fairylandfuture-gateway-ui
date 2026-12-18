import { useEffect } from 'react';
import { useLocation } from 'react-router';

import { stripLanguagePrefix } from '@/shared/i18n/language';

import { getVisitFromPath } from './palette-pages';
import { recordRecentVisit } from './recent-visits-storage';

/** 记下打开过的页面、站点和用户,全局搜索没有输入时显示 */
export function useRecordRecentVisit(): void {
  const { pathname } = useLocation();
  useEffect(() => {
    const visit = getVisitFromPath(stripLanguagePrefix(pathname));
    if (visit) {
      recordRecentVisit(visit);
    }
  }, [pathname]);
}

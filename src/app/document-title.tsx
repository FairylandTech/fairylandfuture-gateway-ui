import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useCurrentRouteHandle } from './route-handle';

/** 页面标题的格式:页面名 · Fairyland Gateway。随语言一起切换 */
export function DocumentTitle() {
  const { t } = useTranslation();
  const handle = useCurrentRouteHandle();
  const pageTitle = handle ? t(`pages.${handle.titleKey}`, { ns: 'app' }) : undefined;
  useEffect(() => {
    document.title = pageTitle ? t('documentTitle', { page: pageTitle }) : t('appName');
  }, [pageTitle, t]);
  return null;
}

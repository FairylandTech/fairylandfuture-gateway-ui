import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { usePageDetailStore } from '@/shared/hooks/page-detail-store';

import { useCurrentRouteHandle } from './route-handle';

/** 页面标题的格式:页面名 · FairylandFuture Gateway。随语言一起切换 */
export function DocumentTitle() {
  const { t } = useTranslation();
  const handle = useCurrentRouteHandle();
  const detail = usePageDetailStore((state) => state.detail);
  const routeTitle = handle ? t(`pages.${handle.titleKey}`, { ns: 'app' }) : undefined;
  // 详情页带上对象的名称,例如“设置 · Customer portals”
  const pageTitle =
    routeTitle && handle?.hasDetail && detail ? `${routeTitle} · ${detail.label}` : routeTitle;
  useEffect(() => {
    document.title = pageTitle ? t('documentTitle', { page: pageTitle }) : t('appName');
  }, [pageTitle, t]);
  return null;
}

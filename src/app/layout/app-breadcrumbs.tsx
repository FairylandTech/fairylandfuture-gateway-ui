import { Breadcrumb, Grid } from 'antd';
import { useTranslation } from 'react-i18next';

import { usePageDetailStore } from '@/shared/hooks/page-detail-store';
import { LocalizedLink } from '@/shared/i18n/localized-link';

import { useCurrentRouteHandle } from '../route-handle';

/** 面包屑。宽度小于 576 时只显示最后一级 */
export function AppBreadcrumbs() {
  const { t } = useTranslation('app');
  const handle = useCurrentRouteHandle();
  const screens = Grid.useBreakpoint();
  const detail = usePageDetailStore((state) => state.detail);
  if (!handle) {
    return null;
  }
  const isNarrow = screens.sm === false;
  const parents = isNarrow ? [] : (handle.parents ?? []);
  const isDetailTitle = Boolean(handle.isDetailTitle && detail);
  const detailItem =
    handle.hasDetail && detail && !isNarrow && !isDetailTitle
      ? [{ key: 'detail', title: <LocalizedLink to={detail.path}>{detail.label}</LocalizedLink> }]
      : [];
  return (
    <nav aria-label={t('header.breadcrumb')}>
      <Breadcrumb
        items={[
          ...parents.map((parent) => ({
            key: parent.titleKey,
            title: parent.path ? (
              <LocalizedLink to={parent.path}>{t(`pages.${parent.titleKey}`)}</LocalizedLink>
            ) : (
              t(`pages.${parent.titleKey}`)
            ),
          })),
          ...detailItem,
          {
            key: 'current',
            title: (
              <span aria-current="page">
                {isDetailTitle && detail ? detail.label : t(`pages.${handle.titleKey}`)}
              </span>
            ),
          },
        ]}
      />
    </nav>
  );
}

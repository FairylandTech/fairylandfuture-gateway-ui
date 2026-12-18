import { PlusOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import { SitesList } from '@/features/sites';
import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { ButtonLink } from '@/shared/ui/button-link';
import { PageHeader } from '@/shared/ui/page-header';

export function SitesPage() {
  const { t } = useTranslation(['app', 'sites']);
  return (
    <>
      <PageHeader
        title={t('app:pages.sites')}
        description={t('sites:list.description')}
        extra={
          <ButtonLink to={ROUTE_PATHS.newSite} type="primary" icon={<PlusOutlined aria-hidden />}>
            {t('sites:list.newSite')}
          </ButtonLink>
        }
      />
      <SitesList />
    </>
  );
}

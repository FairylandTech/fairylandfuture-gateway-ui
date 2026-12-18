import { useTranslation } from 'react-i18next';

import { NewSiteForm } from '@/features/sites';
import { PageHeader } from '@/shared/ui/page-header';

export function NewSitePage() {
  const { t } = useTranslation(['app', 'sites']);
  return (
    <>
      <PageHeader title={t('app:pages.newSite')} description={t('sites:form.newDescription')} />
      <NewSiteForm />
    </>
  );
}

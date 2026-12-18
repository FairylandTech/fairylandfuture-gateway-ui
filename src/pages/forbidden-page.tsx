import { LockOutlined } from '@ant-design/icons';
import { useTranslation } from 'react-i18next';

import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { ButtonLink } from '@/shared/ui/button-link';
import { StatusResult } from '@/shared/ui/status-result';

/** 普通用户直接输入管理员页面的地址时显示,不发请求 */
export function ForbiddenPage() {
  const { t } = useTranslation('app');
  return (
    <StatusResult
      icon={<LockOutlined aria-hidden />}
      title={t('forbidden.title')}
      description={t('forbidden.description')}
      actions={
        <ButtonLink to={ROUTE_PATHS.overview} type="primary">
          {t('forbidden.backToOverview')}
        </ButtonLink>
      }
    />
  );
}

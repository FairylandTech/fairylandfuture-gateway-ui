import { FileSearchOutlined } from '@ant-design/icons';
import { Flex } from 'antd';
import { useTranslation } from 'react-i18next';

import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { ButtonLink } from '@/shared/ui/button-link';
import { StatusResult } from '@/shared/ui/status-result';

/** 不存在的地址,以及普通用户访问别人的站点(后端返回 404) */
export function NotFoundPage() {
  const { t } = useTranslation('app');
  return (
    <StatusResult
      icon={<FileSearchOutlined aria-hidden />}
      title={t('notFound.title')}
      description={t('notFound.description')}
      actions={
        <Flex gap={8} justify="center" wrap>
          <ButtonLink to={ROUTE_PATHS.overview} type="primary">
            {t('notFound.backToOverview')}
          </ButtonLink>
          <ButtonLink to={ROUTE_PATHS.sites}>{t('notFound.viewSites')}</ButtonLink>
        </Flex>
      }
    />
  );
}

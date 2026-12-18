import { CloseCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, useRouteError } from 'react-router';

import { NotFoundPage } from '@/pages/not-found-page';
import { StatusResult } from '@/shared/ui/status-result';

/** 全局的错误边界:渲染出错或懒加载失败时,说明情况并可以重新加载 */
export function RouteErrorBoundary() {
  const { t } = useTranslation('app');
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }
  return (
    <StatusResult
      tone="error"
      icon={<CloseCircleOutlined aria-hidden />}
      title={t('crash.title')}
      description={t('crash.description')}
      actions={
        <Button
          type="primary"
          icon={<ReloadOutlined aria-hidden />}
          onClick={() => window.location.reload()}
        >
          {t('crash.reload')}
        </Button>
      }
    />
  );
}

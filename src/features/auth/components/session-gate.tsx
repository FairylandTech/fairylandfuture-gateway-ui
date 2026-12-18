import { LogoutOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { isApiError } from '@/shared/api/api-error';
import { ErrorState } from '@/shared/ui/error-state';
import { FullPageLoading } from '@/shared/ui/full-page-loading';

import { useSessionCheckQuery } from '../api/auth-queries';
import { useSession } from './session-hooks';

export interface SessionGateProps {
  children: ReactNode;
}

/**
 * 打开页面时如果有保存的密钥,先用 GET /api/v1/me 验证,验证完成前不渲染页面。
 * 密钥无效(401)时清除;网关暂时连不上时保留密钥,可以重试。
 */
export function SessionGate({ children }: SessionGateProps) {
  const { t } = useTranslation('auth');
  const status = useSession((state) => state.status);
  const apiKey = useSession((state) => state.apiKey);
  const confirmSession = useSession((state) => state.confirmSession);
  const endSession = useSession((state) => state.endSession);
  const isChecking = status === 'checking';
  const check = useSessionCheckQuery(apiKey, isChecking);

  useEffect(() => {
    if (!isChecking) {
      return;
    }
    if (check.data) {
      confirmSession(check.data);
    } else if (isApiError(check.error) && check.error.status === 401) {
      endSession('expired');
    }
  }, [isChecking, check.data, check.error, confirmSession, endSession]);

  if (!isChecking) {
    return children;
  }
  if (check.isError && !(isApiError(check.error) && check.error.status === 401)) {
    return (
      <ErrorState
        title={t('sessionCheck.errorTitle')}
        error={check.error}
        isRetrying={check.isFetching}
        onRetry={() => void check.refetch()}
        extraActions={
          <Button icon={<LogoutOutlined aria-hidden />} onClick={() => endSession('signed-out')}>
            {t('sessionCheck.signOut')}
          </Button>
        }
      />
    );
  }
  return <FullPageLoading />;
}

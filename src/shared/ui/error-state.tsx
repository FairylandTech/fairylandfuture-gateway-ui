import { CloseCircleOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Result, Typography } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useApiErrorText } from '@/shared/hooks/use-api-error-text';

import styles from './error-state.module.css';
import { TraceId } from './trace-id';

export interface ErrorStateProps {
  /** 哪里失败,例如“无法加载 API Key” */
  title?: ReactNode;
  error: unknown;
  onRetry?: () => void;
  isRetrying?: boolean;
  /** 重试旁边的其他操作 */
  extraActions?: ReactNode;
}

/** 加载失败:说明原因,可以重试,并给出 trace id 方便查日志 */
export function ErrorState({
  title,
  error,
  onRetry,
  isRetrying = false,
  extraActions,
}: ErrorStateProps) {
  const { t } = useTranslation(['common', 'errors']);
  const describeError = useApiErrorText();
  const text = describeError(error);
  return (
    <Result
      className={styles.errorState}
      icon={<CloseCircleOutlined aria-hidden className={styles.icon} />}
      title={title ?? t('error.loadTitle')}
      subTitle={
        <>
          <Typography.Paragraph type="secondary" className={styles.message}>
            {text.message}
          </Typography.Paragraph>
          {text.serverMessage ? (
            <Typography.Paragraph type="secondary" className={styles.message}>
              {t('errors:serverSaid', { message: text.serverMessage })}
            </Typography.Paragraph>
          ) : null}
          {text.traceId ? <TraceId traceId={text.traceId} /> : null}
        </>
      }
      extra={
        <>
          {onRetry ? (
            <Button icon={<ReloadOutlined aria-hidden />} loading={isRetrying} onClick={onRetry}>
              {t('actions.retry')}
            </Button>
          ) : null}
          {extraActions}
        </>
      }
    />
  );
}

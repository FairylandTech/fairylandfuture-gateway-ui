import { Alert } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { useApiErrorText } from '@/shared/hooks/use-api-error-text';

import { TraceId } from './trace-id';

export interface ErrorAlertProps {
  error: unknown;
  /** 哪个操作失败,例如“无法保存” */
  title?: ReactNode;
  onClose?: () => void;
}

/** 修改失败时就地显示的提示条。500 和不认识的错误附上 trace id */
export function ErrorAlert({ error, title, onClose }: ErrorAlertProps) {
  const { t } = useTranslation(['common', 'errors']);
  const describeError = useApiErrorText();
  const text = describeError(error);
  const description = (
    <>
      {title ? <div>{text.message}</div> : null}
      {text.serverMessage ? (
        <div>{t('errors:serverSaid', { message: text.serverMessage })}</div>
      ) : null}
      {text.shouldShowTraceId && text.traceId ? <TraceId traceId={text.traceId} /> : null}
    </>
  );
  const hasDescription =
    Boolean(title) ||
    Boolean(text.serverMessage) ||
    (text.shouldShowTraceId && Boolean(text.traceId));
  return (
    <Alert
      type="error"
      showIcon
      role="alert"
      title={title ?? text.message}
      description={hasDescription ? description : undefined}
      closable={onClose ? { onClose } : false}
    />
  );
}

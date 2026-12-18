import { useTranslation } from 'react-i18next';

import { describeApiError, type ErrorDescription } from '@/shared/api/describe-api-error';
import { useLanguage } from '@/shared/i18n/use-language';
import { formatBytes, formatDateTime } from '@/shared/lib/format';

export interface ApiErrorText {
  /** 当前语言的说明 */
  message: string;
  /** 后端的原文(只有中文),没有对应翻译时附上 */
  serverMessage: string | undefined;
  traceId: string | undefined;
  shouldShowTraceId: boolean;
}

/** 按 errorCode 翻译请求的错误 */
export function useApiErrorText(): (error: unknown) => ApiErrorText {
  const { t } = useTranslation('errors');
  const language = useLanguage();
  return (error: unknown) => {
    const description: ErrorDescription = describeApiError(error);
    const values: Record<string, string | number> = { ...description.values };
    for (const [name, value] of Object.entries(description.dateTimeValues)) {
      values[name] = formatDateTime(value);
    }
    for (const [name, value] of Object.entries(description.byteValues)) {
      values[name] = formatBytes(value, language);
    }
    return {
      message: t(description.messageKey, values),
      serverMessage: description.serverMessage,
      traceId: description.traceId,
      shouldShowTraceId: description.shouldShowTraceId,
    };
  };
}

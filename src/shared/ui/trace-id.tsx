import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { CopyButton } from './copy-button';
import styles from './trace-id.module.css';

export interface TraceIdProps {
  traceId: string;
}

/** 32 个字符的 trace id,用来在服务器的日志里查找这次请求 */
export function TraceId({ traceId }: TraceIdProps) {
  const { t } = useTranslation();
  return (
    <Flex align="center" gap={8} wrap className={styles.traceId}>
      <Typography.Text type="secondary">{t('error.traceId')}</Typography.Text>
      <Typography.Text className={styles.value}>{traceId}</Typography.Text>
      <CopyButton value={traceId} label={t('error.copyTraceId')} />
    </Flex>
  );
}

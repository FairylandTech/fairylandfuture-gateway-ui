import { CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { Tooltip } from 'antd';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { ROUTE_PATHS } from '@/shared/config/route-paths';
import { useMediaQuery } from '@/shared/hooks/use-media-query';
import { LocalizedLink } from '@/shared/i18n/localized-link';

import { useSystemStatusQuery } from '../api/system-queries';
import { getSystemHealth, type SystemHealth } from '../model/system-status';
import styles from './system-health-indicator.module.css';

const HEALTH_ICONS: Record<SystemHealth, ReactNode> = {
  healthy: <CheckCircleFilled aria-hidden />,
  kongUnreachable: <CloseCircleFilled aria-hidden />,
  outOfSync: <ExclamationCircleFilled aria-hidden />,
};

/** 宽度小于这个值时,正常的健康指示只显示图标,给面包屑留出空间 */
const COMPACT_MEDIA_QUERY = '(max-width: 1359px)';

/**
 * 顶栏的系统健康指示,只给管理员显示。出问题时整块变为错误色或警告色的浅底,并始终显示文字。
 */
export function SystemHealthIndicator() {
  const { t } = useTranslation('system');
  const { data } = useSystemStatusQuery();
  const isNarrow = useMediaQuery(COMPACT_MEDIA_QUERY);
  if (!data) {
    return null;
  }
  const health = getSystemHealth(data);
  const text = t(`health.${health}`);
  const isCompact = health === 'healthy' && isNarrow;
  return (
    <Tooltip title={isCompact ? text : undefined}>
      <LocalizedLink
        to={ROUTE_PATHS.system}
        className={`${styles.indicator} ${styles[health]}`}
        aria-label={t('health.label', { status: text })}
      >
        <span className={styles.icon}>{HEALTH_ICONS[health]}</span>
        {isCompact ? null : <span>{text}</span>}
      </LocalizedLink>
    </Tooltip>
  );
}

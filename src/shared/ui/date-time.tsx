import { Tooltip } from 'antd';

import { useLanguage } from '@/shared/i18n/use-language';
import {
  formatDateTime,
  formatDateTimeWithSeconds,
  formatFullDateTime,
  formatRelativeTime,
  formatTime,
  formatTimeWithSeconds,
} from '@/shared/lib/format';

export interface DateTimeProps {
  /** ISO 8601 */
  value: string;
  /** 显示“3 分钟前”这样的相对时间 */
  isRelative?: boolean;
  /** 精确到秒 */
  hasSeconds?: boolean;
  /** 只显示时间,不显示日期。用在已经知道是哪一天的地方 */
  isTimeOnly?: boolean;
}

/** 时间按浏览器的时区显示,悬停时显示完整的时间 */
export function DateTime({
  value,
  isRelative = false,
  hasSeconds = false,
  isTimeOnly = false,
}: DateTimeProps) {
  const language = useLanguage();
  const text = isRelative
    ? formatRelativeTime(value, language)
    : isTimeOnly
      ? hasSeconds
        ? formatTimeWithSeconds(value)
        : formatTime(value)
      : hasSeconds
        ? formatDateTimeWithSeconds(value)
        : formatDateTime(value);
  return (
    <Tooltip title={formatFullDateTime(value, language)}>
      <time dateTime={value}>{text}</time>
    </Tooltip>
  );
}

/**
 * 日期、数字、字节数的格式化。都用 Intl 按当前语言格式化,时间按浏览器的时区显示。
 * 列表里的时间在两种语言下都用 ISO 的写法,例如 2026-12-18 14:32;悬停时显示完整的时间。
 */

export type DateInput = string | number | Date;

function toDate(value: DateInput): Date | undefined {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** 2026-12-18 14:32,浏览器的时区 */
export function formatDateTime(value: DateInput): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 2026-12-18 14:32:08,浏览器的时区。操作日志这类需要精确到秒的地方用 */
export function formatDateTimeWithSeconds(value: DateInput): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return `${formatDateTime(date)}:${pad(date.getSeconds())}`;
}

/** 14:32,浏览器的时区 */
export function formatTime(value: DateInput): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 14:32:08,浏览器的时区 */
export function formatTimeWithSeconds(value: DateInput): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return `${formatTime(date)}:${pad(date.getSeconds())}`;
}

/** 在浏览器的时区里是不是同一天 */
export function isSameDay(left: DateInput, right: DateInput): boolean {
  const leftDate = toDate(left);
  const rightDate = toDate(right);
  return (
    leftDate !== undefined &&
    rightDate !== undefined &&
    formatDate(leftDate) === formatDate(rightDate)
  );
}

/** 2026-12-18,浏览器的时区 */
export function formatDate(value: DateInput): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 悬停时显示的完整时间,带秒和时区 */
export function formatFullDateTime(value: DateInput, language: string): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return new Intl.DateTimeFormat(language, {
    dateStyle: 'full',
    timeStyle: 'long',
  }).format(date);
}

const RELATIVE_UNITS: readonly [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
  ['second', 1],
];

/** “3 分钟前”“in 2 days” */
export function formatRelativeTime(
  value: DateInput,
  language: string,
  now: Date = new Date(),
): string {
  const date = toDate(value);
  if (!date) {
    return '';
  }
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
  for (const [unit, unitSeconds] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= unitSeconds || unit === 'second') {
      return formatter.format(Math.trunc(seconds / unitSeconds), unit);
    }
  }
  return formatter.format(0, 'second');
}

export function formatNumber(value: number, language: string): string {
  return new Intl.NumberFormat(language).format(value);
}

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

/** 按 1024 进位:1536 → 1.5 KB */
export function formatBytes(bytes: number, language: string): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '';
  }
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < BYTE_UNITS.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const number = new Intl.NumberFormat(language, {
    maximumFractionDigits: unitIndex === 0 || value >= 100 ? 0 : 1,
  }).format(value);
  return `${number} ${BYTE_UNITS[unitIndex]}`;
}

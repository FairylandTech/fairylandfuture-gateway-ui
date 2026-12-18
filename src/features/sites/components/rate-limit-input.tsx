import { Flex, InputNumber } from 'antd';
import { useTranslation } from 'react-i18next';

import styles from './site-form.module.css';

export interface RateLimitValue {
  second?: number | null;
  minute?: number | null;
  hour?: number | null;
}

export interface RateLimitInputProps {
  value?: RateLimitValue;
  onChange?: (value: RateLimitValue) => void;
  /** 读屏软件读出的规则编号 */
  ruleLabel: string;
  isInvalid?: boolean;
}

const WINDOWS = ['second', 'minute', 'hour'] as const;

/** 限流:每秒、每分钟、每小时最多的请求数,至少填写一个 */
export function RateLimitInput({
  value,
  onChange,
  ruleLabel,
  isInvalid = false,
}: RateLimitInputProps) {
  const { t } = useTranslation('sites');
  const labels = {
    second: t('rules.perSecond'),
    minute: t('rules.perMinute'),
    hour: t('rules.perHour'),
  };
  return (
    <Flex gap={8} wrap className={styles.rateLimitInputs}>
      {WINDOWS.map((window) => (
        <InputNumber<number>
          key={window}
          min={1}
          precision={0}
          value={value?.[window] ?? null}
          status={isInvalid ? 'error' : undefined}
          suffix={labels[window]}
          aria-label={`${ruleLabel} · ${t('rules.rateLimit')} ${labels[window]}`}
          onChange={(next) => onChange?.({ ...value, [window]: next })}
          className={styles.rateLimitInput}
        />
      ))}
    </Flex>
  );
}

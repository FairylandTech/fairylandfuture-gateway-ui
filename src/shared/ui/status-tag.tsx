import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';

import { STATUS_TAG_PRESETS, type StatusTagName, type StatusTagPreset } from './status-tag-presets';
import { useToneProps } from './use-tone-props';

export interface StatusTagProps {
  status: StatusTagName;
  /** “N 天后过期”这类带数量的文案 */
  count?: number;
  /** 悬停时的补充说明,例如证书的失败原因 */
  title?: string;
  /** 代替预设的文案,颜色和图标不变。例如“转发 · 2” */
  label?: string;
}

/** 各处的状态都用它显示,颜色、图标、文案集中在 STATUS_TAG_PRESETS 和 status 命名空间里 */
export function StatusTag({ status, count, title, label }: StatusTagProps) {
  const { t } = useTranslation('status');
  const preset: StatusTagPreset = STATUS_TAG_PRESETS[status];
  const toneProps = useToneProps(preset.tone);
  const Icon = preset.icon;
  return (
    <Tag {...toneProps} icon={<Icon aria-hidden spin={preset.isSpinning ?? false} />} title={title}>
      {label ?? (count === undefined ? t(status) : t(status, { count }))}
    </Tag>
  );
}

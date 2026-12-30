import { Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/shared/i18n/use-language';

import type { PluginConfig } from '../model/plugin';
import { summarizeConfig, type SummaryItem } from '../model/plugin-summary';
import styles from './plugins.module.css';

/** 名单最多直接列出的项数,其余的显示数量,可以复制全部 */
const MAX_LISTED_ITEMS = 3;

function ListItems({ items }: { items: readonly string[] }) {
  const { t } = useTranslation('plugins');
  const rest = items.length - MAX_LISTED_ITEMS;
  if (rest <= 0) {
    return <span className={styles.mono}>{items.join(', ')}</span>;
  }
  return (
    <Typography.Text
      copyable={{ text: items.join('\n'), tooltips: [t('summary.copyAll'), undefined] }}
      title={items.join('\n')}
    >
      <span className={styles.mono}>{items.slice(0, MAX_LISTED_ITEMS).join(', ')}</span>{' '}
      {t('summary.more', { count: rest })}
    </Typography.Text>
  );
}

function SummaryLine({ item }: { item: SummaryItem }) {
  const { t } = useTranslation('plugins');
  const separator = useLanguage() === 'en' ? ': ' : ':';
  if (item.kind === 'raw') {
    return (
      <span className={styles.mono}>
        {item.field}
        {separator}
        {item.text}
      </span>
    );
  }
  if ('items' in item) {
    return (
      <>
        {t(`summary.${item.kind}`)}
        {separator}
        <ListItems items={item.items} />
      </>
    );
  }
  return 'count' in item
    ? t(`summary.${item.kind}`, { count: item.count })
    : t(`summary.${item.kind}`);
}

export interface PluginConfigSummaryProps {
  plugin: string;
  config: PluginConfig;
  /** 是最终结果,不是某一层的设置 */
  isEffective?: boolean;
}

/** 配置的内容,一项一行 */
export function PluginConfigSummary({
  plugin,
  config,
  isEffective = false,
}: PluginConfigSummaryProps) {
  const items = summarizeConfig(plugin, config, { isEffective });
  return items.length === 0 ? null : (
    <ul className={styles.summary}>
      {items.map((item) => (
        <li key={item.kind === 'raw' ? item.field : item.kind}>
          <SummaryLine item={item} />
        </li>
      ))}
    </ul>
  );
}

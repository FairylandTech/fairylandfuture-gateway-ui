import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { useIsAdmin } from '@/features/auth';
import { useLanguage } from '@/shared/i18n/use-language';
import { StatusTag } from '@/shared/ui/status-tag';

import { RATE_LIMITING, type EffectivePlugin, type RateLimitBy } from '../model/plugin';
import { PluginConfigSummary } from './plugin-config-summary';

export interface EffectivePluginResultProps {
  plugin: EffectivePlugin;
  /** 限流按什么计数。不需要显示时不传 */
  rateLimitBy?: RateLimitBy;
}

/** 最终是否启用,以及生效的配置 */
export function EffectivePluginResult({ plugin, rateLimitBy }: EffectivePluginResultProps) {
  const { t } = useTranslation('plugins');
  return (
    <Flex vertical gap={4} align="flex-start">
      <StatusTag status={plugin.isEnabled ? 'pluginOn' : 'pluginOff'} />
      {plugin.isEnabled && plugin.config ? (
        <PluginConfigSummary plugin={plugin.name} config={plugin.config} isEffective />
      ) : null}
      <GlobalDenyCount plugin={plugin} />
      {plugin.isEnabled && plugin.name === RATE_LIMITING && rateLimitBy ? (
        <Typography.Text type="secondary">{t(`rateLimitBy.${rateLimitBy}`)}</Typography.Text>
      ) : null}
    </Flex>
  );
}

/** 普通用户看不到全局黑名单的地址,要说明还有这些地址在生效 */
function GlobalDenyCount({ plugin }: { plugin: EffectivePlugin }) {
  const { t } = useTranslation('plugins');
  const isAdmin = useIsAdmin();
  if (plugin.origin.kind !== 'ipLists' || plugin.origin.globalDenyCount === 0) {
    return null;
  }
  const count = plugin.origin.globalDenyCount;
  return (
    <Typography.Text type="secondary">
      {isAdmin ? t('source.globalDeny', { count }) : t('source.globalDenyHidden', { count })}
    </Typography.Text>
  );
}

/** 最终结果来自哪一层。IP 名单的白名单和黑名单分开说明 */
export function EffectivePluginSource({ plugin }: { plugin: EffectivePlugin }) {
  const { t } = useTranslation('plugins');
  const language = useLanguage();
  const { origin } = plugin;
  if (origin.kind === 'single') {
    return (
      <Flex vertical gap={4} align="flex-start">
        <Typography.Text type={origin.source === 'NONE' ? 'secondary' : undefined}>
          {t(`source.${origin.source}`)}
        </Typography.Text>
        {origin.isEnforced ? <StatusTag status="pluginEnforced" /> : null}
      </Flex>
    );
  }
  if (origin.allow === 'NONE' && origin.deny.length === 0) {
    return <Typography.Text type="secondary">{t('source.NONE')}</Typography.Text>;
  }
  const sources = new Intl.ListFormat(language, { type: 'conjunction' }).format(
    origin.deny.map((source) => t(`source.${source}`)),
  );
  return (
    <Flex vertical gap={4} align="flex-start">
      {origin.allow === 'NONE' ? null : (
        <span>{t('source.allow', { source: t(`source.${origin.allow}`) })}</span>
      )}
      {origin.deny.length === 0 ? null : <span>{t('source.deny', { sources })}</span>}
      {origin.isDenyEnforced ? <StatusTag status="pluginEnforced" /> : null}
    </Flex>
  );
}

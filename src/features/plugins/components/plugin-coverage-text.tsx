import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/shared/i18n/use-language';

import { KEY_AUTH } from '../model/plugin';
import type { PluginCoverage } from '../model/plugin-coverage';
import { PluginConfigSummary } from './plugin-config-summary';

export interface PluginCoverageTextProps {
  coverage: PluginCoverage;
  /** 站点的访问密钥数量,还没有加载时为 undefined */
  accessKeyCount: number | undefined;
}

/** 一个插件在站点上最终生效的情况:几条规则、来自哪一层、配置 */
export function PluginCoverageText({ coverage, accessKeyCount }: PluginCoverageTextProps) {
  const { t } = useTranslation('plugins');
  const language = useLanguage();
  const { name, ruleCount, enabledCount, sources, config } = coverage;
  if (enabledCount === 0) {
    return <Typography.Text type="secondary">{t('coverage.none')}</Typography.Text>;
  }
  const sourceText = new Intl.ListFormat(language, { type: 'conjunction' }).format(
    sources.map((source) => t(`coverage.sources.${source}`)),
  );
  return (
    <Flex vertical gap={2}>
      <span>
        {enabledCount === ruleCount
          ? t('coverage.all', { count: ruleCount })
          : t('coverage.some', { count: enabledCount, total: ruleCount })}
        {sourceText ? (
          <Typography.Text type="secondary">
            {' '}
            · {t('coverage.from', { sources: sourceText })}
          </Typography.Text>
        ) : null}
      </span>
      {config === null ? (
        <Typography.Text type="secondary">{t('coverage.differs')}</Typography.Text>
      ) : name === KEY_AUTH ? null : (
        <PluginConfigSummary plugin={name} config={config} isEffective />
      )}
      {name === KEY_AUTH && accessKeyCount === 0 ? (
        <Typography.Text type="warning">{t('coverage.noKeys')}</Typography.Text>
      ) : null}
    </Flex>
  );
}

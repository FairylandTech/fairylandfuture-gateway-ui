import { Flex, Typography } from 'antd';
import { useTranslation } from 'react-i18next';

import { StatusTag } from '@/shared/ui/status-tag';

import type { PluginSetting } from '../model/plugin';
import { PluginConfigSummary } from './plugin-config-summary';

export interface OwnPluginSettingProps {
  /** 插件的名称 */
  name: string;
  /** 没有设置时为 undefined,表示继承 */
  setting: PluginSetting | undefined;
}

/** 本层自己的选择和填写的内容 */
export function OwnPluginSetting({ name, setting }: OwnPluginSettingProps) {
  const { t } = useTranslation('plugins');
  if (!setting) {
    return <StatusTag status="pluginInherit" />;
  }
  return (
    <Flex vertical gap={4} align="flex-start">
      <StatusTag status={setting.mode === 'DISABLED' ? 'pluginDisabled' : 'pluginOverride'} />
      {setting.config ? <PluginConfigSummary plugin={name} config={setting.config} /> : null}
      {setting.isOverriddenByEnforced ? (
        <Typography.Text type="secondary">{t('state.overriddenByEnforced')}</Typography.Text>
      ) : null}
      {setting.isGlobalDenyEnforced ? (
        <Typography.Text type="secondary">{t('state.globalDenyEnforced')}</Typography.Text>
      ) : null}
    </Flex>
  );
}

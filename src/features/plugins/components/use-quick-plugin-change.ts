import { useTranslation } from 'react-i18next';

import type { PluginDefinition, PluginSetting } from '../model/plugin';
import type { PendingPluginChange } from './plugin-preview-modal';
import { usePluginText } from './use-plugin-text';

/** 禁用或恢复继承时,确认框里的说明 */
export function useQuickPluginChange(level: 'SITE' | 'RULE', targetLabel: string) {
  const { t } = useTranslation('plugins');
  const { getTitle } = usePluginText();
  return (
    scope: PendingPluginChange['scope'],
    definition: PluginDefinition,
    mode: 'DISABLED' | 'INHERIT',
    /** 本层现在的设置。禁用后,填写的内容不保留 */
    setting?: PluginSetting,
  ): PendingPluginChange => {
    const plugin = getTitle(definition);
    const isSite = level === 'SITE';
    return mode === 'DISABLED'
      ? {
          scope,
          definition,
          input: { mode },
          title: t('preview.disableTitle', { plugin, target: targetLabel }),
          description: [
            isSite ? t('preview.disableSite') : t('preview.disableRule'),
            Object.keys(setting?.config ?? {}).length > 0 ? t('preview.configLost') : '',
          ]
            .join(' ')
            .trim(),
          confirmText: t('preview.confirmDisable'),
          doneText: t('preview.disabled', { plugin }),
        }
      : {
          scope,
          definition,
          input: { mode },
          title: t('preview.inheritTitle', { plugin, target: targetLabel }),
          description: isSite ? t('preview.inheritSite') : t('preview.inheritRule'),
          confirmText: t('preview.confirmInherit'),
          doneText: t('preview.inherited', { plugin }),
        };
  };
}

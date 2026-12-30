import { Button, Flex } from 'antd';
import { useTranslation } from 'react-i18next';

import type { PluginDefinition, PluginMode } from '../model/plugin';
import { usePluginText } from './use-plugin-text';

export interface PluginActionsProps {
  definition: PluginDefinition;
  mode: PluginMode;
  onEdit: () => void;
  onDisable: () => void;
  onInherit: () => void;
}

/** “禁用”和“恢复继承”是两个独立的操作:禁用后不再使用上级的设置,恢复继承后使用上级的 */
export function PluginActions({
  definition,
  mode,
  onEdit,
  onDisable,
  onInherit,
}: PluginActionsProps) {
  const { t } = useTranslation('plugins');
  const { getTitle } = usePluginText();
  const plugin = getTitle(definition);
  const renderAction = (action: 'set' | 'edit' | 'disable' | 'inherit', onClick: () => void) => (
    <Button
      type="link"
      size="small"
      aria-label={t('actions.label', { action: t(`actions.${action}`), plugin })}
      onClick={onClick}
    >
      {t(`actions.${action}`)}
    </Button>
  );
  return (
    <Flex justify="flex-end" gap={4} wrap>
      {renderAction(mode === 'OVERRIDE' ? 'edit' : 'set', onEdit)}
      {mode === 'DISABLED' ? null : renderAction('disable', onDisable)}
      {mode === 'INHERIT' ? null : renderAction('inherit', onInherit)}
    </Flex>
  );
}

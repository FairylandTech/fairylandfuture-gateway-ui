import { Flex, Typography } from 'antd';

import type { PluginDefinition } from '../model/plugin';
import { usePluginText } from './use-plugin-text';

/** 插件的名称和一句说明 */
export function PluginName({ definition }: { definition: PluginDefinition }) {
  const { getTitle, getDescription } = usePluginText();
  return (
    <Flex vertical gap={2}>
      <Typography.Text strong>{getTitle(definition)}</Typography.Text>
      <Typography.Text type="secondary">{getDescription(definition)}</Typography.Text>
    </Flex>
  );
}

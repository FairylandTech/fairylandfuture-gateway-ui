import { usePluginDefinitionsQuery } from '../api/plugin-queries';
import {
  buildInitialPlugins,
  type InitialPlugins,
  type InitialPluginTarget,
} from '../model/initial-plugins';

/** 把 InitialPluginsField 在表单里的值转换成提交的内容 */
export function useInitialPluginsBuilder(): (
  value: unknown,
  target: InitialPluginTarget,
) => InitialPlugins {
  const definitions = usePluginDefinitionsQuery().data ?? [];
  return (value, target) => buildInitialPlugins(definitions, value, target);
}

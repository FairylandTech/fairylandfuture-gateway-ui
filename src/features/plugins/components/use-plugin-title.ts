import { usePluginText } from './use-plugin-text';

/** 按插件名取显示的名称。不认识的显示插件名 */
export function usePluginTitle(): (name: string) => string {
  const { getTitle } = usePluginText();
  return (name) => getTitle({ name, title: name });
}

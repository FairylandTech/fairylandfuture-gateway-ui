import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export { PLUGIN_QUERY_KEYS, useReadRulePluginSettings } from './api/plugin-queries';
export { InitialPluginsField } from './components/initial-plugins-field';
export { PluginsPlaceholder } from './components/plugins-placeholder';
export { SitePluginsPanel } from './components/site-plugins-panel';
export { useInitialPluginsBuilder } from './components/use-initial-plugins-builder';
export { usePluginTitle } from './components/use-plugin-title';

export const PLUGINS_LOCALES = { en, 'zh-CN': zhCN };

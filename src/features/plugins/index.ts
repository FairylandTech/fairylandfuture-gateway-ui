import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export {
  PLUGIN_QUERY_KEYS,
  useReadRulePluginSettings,
  useSiteEffectivePlugins,
} from './api/plugin-queries';
export { GlobalPlugins } from './components/global-plugins';
export { InitialPluginsField } from './components/initial-plugins-field';
export { PluginCoverageText } from './components/plugin-coverage-text';
export { SitePluginsPanel } from './components/site-plugins-panel';
export { useInitialPluginsBuilder } from './components/use-initial-plugins-builder';
export { useKeyRequiredPaths } from './components/use-key-required-paths';
export { usePluginTitle } from './components/use-plugin-title';
export { summarizeCoverage } from './model/plugin-coverage';

export const PLUGINS_LOCALES = { en, 'zh-CN': zhCN };

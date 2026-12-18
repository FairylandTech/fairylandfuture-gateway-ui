import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export { SITE_KEY_QUERY_KEYS, useSiteKeysQuery } from './api/site-key-queries';
export { SiteKeysPanel } from './components/site-keys-panel';
export { type SiteKey } from './model/site-key';

export const SITE_KEYS_LOCALES = { en, 'zh-CN': zhCN };

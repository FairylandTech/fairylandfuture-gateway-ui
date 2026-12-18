import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

export { API_KEY_QUERY_KEYS, useMyApiKeysQuery } from './api/api-key-queries';
export { MyApiKeys } from './components/my-api-keys';
export { UserApiKeysCard } from './components/user-api-keys-card';
export { type ApiKey } from './model/api-key';

export const API_KEYS_LOCALES = { en, 'zh-CN': zhCN };

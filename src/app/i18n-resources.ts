import { AUTH_LOCALES } from '@/features/auth';
import { SYSTEM_LOCALES } from '@/features/system';
import { mergeLocaleBundles } from '@/shared/i18n/i18n';
import { SHARED_LOCALES } from '@/shared/i18n/shared-locales';

import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

/** 全部命名空间。命名空间就是模块名 */
export const I18N_RESOURCES = mergeLocaleBundles({
  ...SHARED_LOCALES,
  app: { en, 'zh-CN': zhCN },
  auth: AUTH_LOCALES,
  system: SYSTEM_LOCALES,
});

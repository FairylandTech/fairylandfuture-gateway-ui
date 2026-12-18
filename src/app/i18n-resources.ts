import { API_KEYS_LOCALES } from '@/features/api-keys';
import { AUDIT_LOGS_LOCALES } from '@/features/audit-logs';
import { AUTH_LOCALES } from '@/features/auth';
import { CERTIFICATES_LOCALES } from '@/features/certificates';
import { COMMAND_PALETTE_LOCALES } from '@/features/command-palette';
import { DASHBOARD_LOCALES } from '@/features/dashboard';
import { PLUGINS_LOCALES } from '@/features/plugins';
import { RELEASES_LOCALES } from '@/features/releases';
import { SITE_KEYS_LOCALES } from '@/features/site-keys';
import { SITES_LOCALES } from '@/features/sites';
import { SYSTEM_LOCALES } from '@/features/system';
import { UPSTREAMS_LOCALES } from '@/features/upstreams';
import { USERS_LOCALES } from '@/features/users';
import { mergeLocaleBundles } from '@/shared/i18n/i18n';
import { SHARED_LOCALES } from '@/shared/i18n/shared-locales';

import en from './locales/en.json';
import zhCN from './locales/zh-CN.json';

/** 全部命名空间。命名空间就是模块名 */
export const I18N_RESOURCES = mergeLocaleBundles({
  ...SHARED_LOCALES,
  app: { en, 'zh-CN': zhCN },
  'api-keys': API_KEYS_LOCALES,
  'audit-logs': AUDIT_LOGS_LOCALES,
  auth: AUTH_LOCALES,
  certificates: CERTIFICATES_LOCALES,
  'command-palette': COMMAND_PALETTE_LOCALES,
  dashboard: DASHBOARD_LOCALES,
  plugins: PLUGINS_LOCALES,
  releases: RELEASES_LOCALES,
  'site-keys': SITE_KEYS_LOCALES,
  sites: SITES_LOCALES,
  system: SYSTEM_LOCALES,
  upstreams: UPSTREAMS_LOCALES,
  users: USERS_LOCALES,
});

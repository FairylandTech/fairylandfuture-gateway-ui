import type { LocaleBundle } from './i18n';
import enCommon from './locales/en/common.json';
import enErrors from './locales/en/errors.json';
import enStatus from './locales/en/status.json';
import zhCommon from './locales/zh-CN/common.json';
import zhErrors from './locales/zh-CN/errors.json';
import zhStatus from './locales/zh-CN/status.json';

/** shared 自己的命名空间:通用文案、错误码的说明、状态标签 */
export const SHARED_LOCALES = {
  common: { en: enCommon, 'zh-CN': zhCommon },
  errors: { en: enErrors, 'zh-CN': zhErrors },
  status: { en: enStatus, 'zh-CN': zhStatus },
} satisfies Record<string, LocaleBundle>;

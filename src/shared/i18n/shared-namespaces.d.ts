import 'i18next';

import type common from './locales/en/common.json';
import type errors from './locales/en/errors.json';
import type status from './locales/en/status.json';

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
  }

  interface ResourceNamespaceMap {
    common: typeof common;
    errors: typeof errors;
    status: typeof status;
  }
}

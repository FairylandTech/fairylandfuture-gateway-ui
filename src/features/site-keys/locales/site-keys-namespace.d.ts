import 'i18next';

import type siteKeys from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'site-keys': typeof siteKeys;
  }
}

import 'i18next';

import type apiKeys from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'api-keys': typeof apiKeys;
  }
}

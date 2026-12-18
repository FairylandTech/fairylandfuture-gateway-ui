import 'i18next';

import type auth from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    auth: typeof auth;
  }
}

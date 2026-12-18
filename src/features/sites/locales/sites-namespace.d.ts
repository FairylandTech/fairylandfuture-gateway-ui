import 'i18next';

import type sites from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    sites: typeof sites;
  }
}

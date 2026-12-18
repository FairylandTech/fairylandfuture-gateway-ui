import 'i18next';

import type releases from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    releases: typeof releases;
  }
}

import 'i18next';

import type certificates from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    certificates: typeof certificates;
  }
}

import 'i18next';

import type system from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    system: typeof system;
  }
}

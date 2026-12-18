import 'i18next';

import type plugins from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    plugins: typeof plugins;
  }
}

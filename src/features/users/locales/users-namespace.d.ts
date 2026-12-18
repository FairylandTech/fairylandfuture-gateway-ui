import 'i18next';

import type users from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    users: typeof users;
  }
}

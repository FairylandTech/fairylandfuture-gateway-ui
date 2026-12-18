import 'i18next';

import type upstreams from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    upstreams: typeof upstreams;
  }
}

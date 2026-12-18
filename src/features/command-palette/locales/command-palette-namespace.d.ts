import 'i18next';

import type commandPalette from './en.json';

declare module 'i18next' {
  interface ResourceNamespaceMap {
    'command-palette': typeof commandPalette;
  }
}

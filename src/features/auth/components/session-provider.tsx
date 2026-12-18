import { useEffect, type ReactNode } from 'react';

import { syncSessionAcrossTabs, type SessionStore } from '../model/session-store';
import { SessionContext } from './session-context';

export interface SessionProviderProps {
  /** 由 app 创建,并在渲染之前接入请求封装 */
  store: SessionStore;
  children: ReactNode;
}

export function SessionProvider({ store, children }: SessionProviderProps) {
  useEffect(() => syncSessionAcrossTabs(store), [store]);
  return <SessionContext value={store}>{children}</SessionContext>;
}

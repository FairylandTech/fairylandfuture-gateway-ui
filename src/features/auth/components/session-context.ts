import { createContext } from 'react';

import type { SessionStore } from '../model/session-store';

export const SessionContext = createContext<SessionStore | null>(null);

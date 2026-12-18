import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

/** 跳转到列表页时带上这个状态,列表页直接打开“新建”的对话框 */
export interface CreateIntentState {
  shouldCreate: true;
}

export const CREATE_INTENT_STATE: CreateIntentState = { shouldCreate: true };

function hasCreateIntent(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    (state as Partial<CreateIntentState>).shouldCreate === true
  );
}

/**
 * 是否是带着“新建”跳转过来的。读到以后清掉地址的状态:浏览器刷新时会保留它,不清掉的话刷新又会打开对话框。
 */
export function useCreateIntent(): boolean {
  const location = useLocation();
  const navigate = useNavigate();
  const state: unknown = location.state;
  const [hasIntent] = useState(() => hasCreateIntent(state));
  const { pathname, search, hash } = location;

  useEffect(() => {
    if (hasCreateIntent(state)) {
      void navigate({ pathname, search, hash }, { replace: true, state: null });
    }
  }, [state, pathname, search, hash, navigate]);

  return hasIntent;
}

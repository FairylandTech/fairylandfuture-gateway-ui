import { Navigate, Outlet, useLocation } from 'react-router';

import { useSession } from '@/features/auth';
import { ROUTE_PATHS } from '@/shared/config/route-paths';
import {
  addLanguagePrefix,
  getLanguageFromPath,
  stripLanguagePrefix,
} from '@/shared/i18n/language';

/** 登录后才能访问。没有登录时跳到登录页,登录后回到原来的地址 */
export function RequireAuth() {
  const status = useSession((state) => state.status);
  const endReason = useSession((state) => state.endReason);
  const location = useLocation();
  if (status === 'signed-in') {
    return <Outlet />;
  }
  const language = getLanguageFromPath(location.pathname);
  const returnPath = stripLanguagePrefix(`${location.pathname}${location.search}${location.hash}`);
  // 主动退出登录时不再回到原来的页面
  const shouldReturn = endReason !== 'signed-out' && returnPath !== '/';
  const search = shouldReturn ? `?${new URLSearchParams({ redirect: returnPath }).toString()}` : '';
  return <Navigate to={`${addLanguagePrefix(ROUTE_PATHS.login, language)}${search}`} replace />;
}

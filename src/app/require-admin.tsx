import { Outlet } from 'react-router';

import { useIsAdmin } from '@/features/auth';
import { ForbiddenPage } from '@/pages/forbidden-page';

/** 管理员的页面。普通用户直接输入地址时显示“没有权限”,不发请求 */
export function RequireAdmin() {
  const isAdmin = useIsAdmin();
  return isAdmin ? <Outlet /> : <ForbiddenPage />;
}

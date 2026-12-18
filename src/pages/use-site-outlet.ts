import { useOutletContext } from 'react-router';

import type { Site } from '@/features/sites';

/** 站点详情的各个标签页从详情的布局取得已经加载的站点 */
export function useSiteOutlet(): Site {
  return useOutletContext<Site>();
}

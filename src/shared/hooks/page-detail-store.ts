import { useEffect } from 'react';
import { create } from 'zustand';

/**
 * 详情页的对象名称,例如站点名称。顶栏的面包屑和页面标题用它代替路由里固定的文字。
 */
export interface PageDetail {
  label: string;
  /** 不带语言前缀的路径,面包屑里点它回到详情的首页 */
  path: string;
}

interface PageDetailState {
  detail: PageDetail | null;
  setDetail: (detail: PageDetail | null) => void;
}

export const usePageDetailStore = create<PageDetailState>((set) => ({
  detail: null,
  setDetail: (detail) => set({ detail }),
}));

/** 在详情页里登记对象名称,离开时清除 */
export function usePageDetail(detail: PageDetail | null): void {
  const setDetail = usePageDetailStore((state) => state.setDetail);
  const label = detail?.label;
  const path = detail?.path;
  useEffect(() => {
    setDetail(label !== undefined && path !== undefined ? { label, path } : null);
    return () => setDetail(null);
  }, [label, path, setDetail]);
}

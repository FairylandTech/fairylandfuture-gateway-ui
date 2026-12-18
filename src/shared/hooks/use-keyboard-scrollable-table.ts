import { useEffect, useRef, type RefObject } from 'react';

/**
 * 横向滚动的表格里如果没有可以聚焦的元素(只有文字),键盘用户没法滚动它。
 * 把 Ant Design 表格的滚动区域设为可以聚焦的区域,并给它一个名称。ref 放在包住表格的元素上。
 */
export function useKeyboardScrollableTable<T extends HTMLElement>(
  label: string,
): RefObject<T | null> {
  const containerRef = useRef<T>(null);
  useEffect(() => {
    const region = containerRef.current?.querySelector<HTMLElement>('.ant-table-content');
    if (region) {
      region.tabIndex = 0;
      region.setAttribute('role', 'region');
      region.setAttribute('aria-label', label);
    }
  });
  return containerRef;
}

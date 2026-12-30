import { useEffect, useRef, type RefObject } from 'react';

/**
 * 出错时把提示滚到能看见的位置。提示在表单最上面,保存按钮在最下面,
 * 长表单保存失败时,不滚动就看不到发生了什么。
 */
export function useScrollToError(error: unknown): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) {
      ref.current?.scrollIntoView({ block: 'center' });
    }
  }, [error]);
  return ref;
}

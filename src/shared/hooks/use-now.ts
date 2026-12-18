import { useEffect, useState } from 'react';

/** 当前时间,每隔一段时间更新一次。用于倒计时、冷却结束这类随时间变化的显示 */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

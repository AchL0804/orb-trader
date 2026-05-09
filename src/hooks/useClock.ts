// 1 秒一次的全局时钟。dev 模式下可被 window.__orbFakeNow 注入伪造时间。
import { useEffect, useState } from 'react';

const FAKE_NOW_EVENT = 'orb:fake-now-changed';

function getNow(): Date {
  if (typeof window !== 'undefined') {
    const fake = (window as { __orbFakeNow?: unknown }).__orbFakeNow;
    if (fake instanceof Date) return new Date(fake);
  }
  return new Date();
}

export function useClock(intervalMs = 1000) {
  const [now, setNow] = useState<Date>(() => getNow());
  useEffect(() => {
    const id = window.setInterval(() => setNow(getNow()), intervalMs);
    const onFake = () => setNow(getNow());
    window.addEventListener(FAKE_NOW_EVENT, onFake);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(FAKE_NOW_EVENT, onFake);
    };
  }, [intervalMs]);
  return now;
}

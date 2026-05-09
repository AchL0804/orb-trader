// 类型安全的 localStorage Hook
// - setValue 直接同步写入 + 派发 'orb:storage'
// - 监听 'orb:storage'：当其它代码（如 dev helper、跨标签）修改同一键时，自动刷新
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadStorage, saveStorage, STORAGE_EVENT } from '../lib/storage';

type Setter<T> = T | ((prev: T) => T);

export function useLocalStorage<T>(key: string, fallback: T) {
  const [value, setLocalValue] = useState<T>(() => loadStorage(key, fallback));
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;

  const setValue = useCallback(
    (next: Setter<T>) => {
      setLocalValue((prev) => {
        const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
        saveStorage(key, v);
        return v;
      });
    },
    [key]
  );

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ key: string }>).detail;
      if (!detail || detail.key !== key) return;
      const fresh = loadStorage<T>(key, fallbackRef.current);
      setLocalValue((prev) => {
        // 自更新和外部更新都会触发本 handler；写回的是同样数据时跳过，避免无意义渲染
        if (JSON.stringify(prev) === JSON.stringify(fresh)) return prev;
        return fresh;
      });
    };
    window.addEventListener(STORAGE_EVENT, handler);
    return () => window.removeEventListener(STORAGE_EVENT, handler);
  }, [key]);

  return [value, setValue] as const;
}

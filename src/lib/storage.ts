// 版本化的 localStorage 封装
// 写入会派发 'orb:storage' 自定义事件，让所有 useLocalStorage 实例同步
// 数据迁移策略：键名带版本号 → 升版本时可读旧键再写新键

export const STORAGE_VERSION = 1;
const PREFIX = 'orb-trader';

export const STORAGE_KEYS = {
  settings: 'settings',
  symbols: 'symbols',
  symbolInputs: 'symbol-inputs',
  trades: 'trades'
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

export const STORAGE_EVENT = 'orb:storage';

function fullKey(key: string, version = STORAGE_VERSION) {
  return `${PREFIX}:v${version}:${key}`;
}

function dispatchChange(key: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STORAGE_EVENT, { detail: { key } }));
}

export function loadStorage<T>(key: string, fallback: T): T {
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(fullKey(key));
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveStorage<T>(key: string, value: T): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(fullKey(key), JSON.stringify(value));
    dispatchChange(key);
  } catch {
    /* 配额满 / Safari 无痕模式 / 用户禁用 — 静默失败 */
  }
}

export function removeStorage(key: string): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(fullKey(key));
    dispatchChange(key);
  } catch {
    /* noop */
  }
}

export function clearAllStorage(): void {
  if (typeof localStorage === 'undefined') return;
  Object.values(STORAGE_KEYS).forEach(removeStorage);
}

export function isStorageEmpty(): boolean {
  if (typeof localStorage === 'undefined') return true;
  return Object.values(STORAGE_KEYS).every(
    (k) => localStorage.getItem(fullKey(k)) == null
  );
}

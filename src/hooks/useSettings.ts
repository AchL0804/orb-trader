import { useLocalStorage } from './useLocalStorage';
import { DEFAULT_SETTINGS, type AppSettings } from '../types/settings';
import { STORAGE_KEYS } from '../lib/storage';

/** 全局设置 hook，含缺省值合并（旧版本无新字段时） */
export function useSettings() {
  const [stored, setStored] = useLocalStorage<AppSettings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS
  );
  // 合并：旧记录可能缺新字段
  const merged: AppSettings = { ...DEFAULT_SETTINGS, ...stored };
  return [merged, setStored] as const;
}

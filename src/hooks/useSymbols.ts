// 标的列表 + 每个标的的最近输入缓存
import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { DEFAULT_SYMBOLS, type SymbolPreset } from '../types/symbol';
import { STORAGE_KEYS } from '../lib/storage';

export interface SymbolFormState {
  orHigh: number | '';
  orLow: number | '';
  breakoutPrice: number | '';
  riskPercent: number;
  rewardRatio: number;
}

export function emptyFormFor(preset: SymbolPreset): SymbolFormState {
  return {
    orHigh: '',
    orLow: '',
    breakoutPrice: '',
    riskPercent: preset.defaultRiskPercent,
    rewardRatio: preset.defaultRR
  };
}

export function useSymbols() {
  const [symbols, setSymbols] = useLocalStorage<SymbolPreset[]>(
    STORAGE_KEYS.symbols,
    DEFAULT_SYMBOLS
  );

  const addSymbol = useCallback(
    (preset: SymbolPreset) => {
      setSymbols((prev) =>
        prev.find((p) => p.symbol === preset.symbol)
          ? prev
          : [...prev, { ...preset, custom: true }]
      );
    },
    [setSymbols]
  );

  const removeSymbol = useCallback(
    (sym: string) => {
      setSymbols((prev) => prev.filter((p) => p.symbol !== sym));
    },
    [setSymbols]
  );

  const updateSymbol = useCallback(
    (oldCode: string, patch: Partial<SymbolPreset>) => {
      setSymbols((prev) =>
        prev.map((p) => (p.symbol === oldCode ? { ...p, ...patch } : p))
      );
    },
    [setSymbols]
  );

  return { symbols, setSymbols, addSymbol, removeSymbol, updateSymbol };
}

export function useSymbolInputs() {
  return useLocalStorage<Record<string, SymbolFormState>>(
    STORAGE_KEYS.symbolInputs,
    {}
  );
}

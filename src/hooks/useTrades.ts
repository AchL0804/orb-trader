// 交易记录 Hook
// 返回 { trades, addTrade, updateTrade, removeTrade, setTrades }
import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';
import type { Trade } from '../types/trade';
import { STORAGE_KEYS } from '../lib/storage';

export function useTrades() {
  const [trades, setTrades] = useLocalStorage<Trade[]>(STORAGE_KEYS.trades, []);

  const addTrade = useCallback(
    (t: Trade) => {
      setTrades((prev) => [...prev, t]);
    },
    [setTrades]
  );

  const updateTrade = useCallback(
    (id: string, patch: Partial<Trade>) => {
      setTrades((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, ...patch, updatedAt: new Date().toISOString() }
            : t
        )
      );
    },
    [setTrades]
  );

  const removeTrade = useCallback(
    (id: string) => {
      setTrades((prev) => prev.filter((t) => t.id !== id));
    },
    [setTrades]
  );

  return { trades, addTrade, updateTrade, removeTrade, setTrades };
}

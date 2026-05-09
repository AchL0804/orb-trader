// 开发阶段调试用：在浏览器 console 通过 window.__orbDev.* 触发风控/日历测试
// 写入会派发 'orb:storage' 事件，所有 React 状态自动同步刷新
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import type { Trade } from '../types/trade';
import { loadStorage, saveStorage, STORAGE_KEYS } from './storage';
import { ET, HK } from './time';

interface OrbDev {
  seedLossStreak: (n: number, lossUsd?: number) => void;
  seedDailyLoss: (totalUsd: number) => void;
  seedMonthlyDrawdown: (drawdownPct: number, accountUsd?: number) => void;
  clearTrades: () => void;
  listTrades: () => Trade[];
  /** 把"现在"伪装成给定 ET 日期的 10:00 ET（盘中时间） */
  setFakeDate: (etDateStr: string, etHour?: number) => void;
  clearFakeDate: () => void;
}

declare global {
  interface Window {
    __orbDev?: OrbDev;
    __orbFakeNow?: Date | null;
  }
}

function todayHkDate(d = new Date()): string {
  return formatInTimeZone(d, HK, 'yyyy-MM-dd');
}

function fakeTrade(overrides: Partial<Trade> & { id: string }): Trade {
  const now = new Date().toISOString();
  const defaults: Trade = {
    id: 'placeholder',
    date: todayHkDate(),
    symbol: 'QQQ',
    direction: 'long',
    orHigh: 100,
    orLow: 99,
    breakoutPrice: 100.1,
    plannedEntry: 100.1,
    plannedStop: 99,
    plannedTarget: 102,
    plannedShares: 30,
    plannedRisk: 30,
    actualEntry: 100.1,
    actualExit: 99,
    actualShares: 30,
    exitReason: 'stop_loss',
    pnl: -30,
    createdAt: now,
    updatedAt: now
  };
  return { ...defaults, ...overrides };
}

export function installDevHelpers() {
  if (typeof window === 'undefined') return;

  const api: OrbDev = {
    seedLossStreak(n, lossUsd = 30) {
      const now = Date.now();
      const trades = loadStorage<Trade[]>(STORAGE_KEYS.trades, []);
      for (let i = 0; i < n; i++) {
        trades.push(
          fakeTrade({
            id: `dev-streak-${now}-${i}`,
            createdAt: new Date(now + i * 1000).toISOString(),
            pnl: -lossUsd
          })
        );
      }
      saveStorage(STORAGE_KEYS.trades, trades);
      console.log(`[orb dev] seeded ${n} losing trades, each $${lossUsd}.`);
    },
    seedDailyLoss(totalUsd) {
      const trades = loadStorage<Trade[]>(STORAGE_KEYS.trades, []);
      trades.push(
        fakeTrade({
          id: `dev-daily-${Date.now()}`,
          pnl: -Math.abs(totalUsd)
        })
      );
      saveStorage(STORAGE_KEYS.trades, trades);
      console.log(`[orb dev] seeded a $${totalUsd} loss for ${todayHkDate()}.`);
    },
    seedMonthlyDrawdown(drawdownPct, accountUsd = 6000) {
      const trades = loadStorage<Trade[]>(STORAGE_KEYS.trades, []);
      const dollarLoss = (drawdownPct / 100) * accountUsd;
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

      // 月初一笔 +$100 设峰值
      const winTime = new Date(monthStart.getTime() + 24 * 3600_000);
      // 五天后一笔大亏 = 100 + dollarLoss → 最终累计 = -dollarLoss
      const lossTime = new Date(monthStart.getTime() + 5 * 24 * 3600_000);
      trades.push(
        fakeTrade({
          id: `dev-mtd-win-${Date.now()}`,
          date: formatInTimeZone(winTime, HK, 'yyyy-MM-dd'),
          createdAt: winTime.toISOString(),
          pnl: 100,
          actualExit: 110,
          exitReason: 'take_profit'
        })
      );
      trades.push(
        fakeTrade({
          id: `dev-mtd-loss-${Date.now()}`,
          date: formatInTimeZone(lossTime, HK, 'yyyy-MM-dd'),
          createdAt: lossTime.toISOString(),
          pnl: -(100 + dollarLoss)
        })
      );
      saveStorage(STORAGE_KEYS.trades, trades);
      console.log(
        `[orb dev] seeded monthly drawdown ≈ ${drawdownPct}% on $${accountUsd} account.`
      );
    },
    clearTrades() {
      saveStorage(STORAGE_KEYS.trades, [] as Trade[]);
      console.log('[orb dev] cleared all trades.');
    },
    listTrades() {
      return loadStorage<Trade[]>(STORAGE_KEYS.trades, []);
    },
    setFakeDate(etDateStr, etHour = 10) {
      const fake = fromZonedTime(
        `${etDateStr} ${String(etHour).padStart(2, '0')}:00:00`,
        ET
      );
      window.__orbFakeNow = fake;
      window.dispatchEvent(new Event('orb:fake-now-changed'));
      console.log(
        `[orb dev] fake "now" = ${etDateStr} ${etHour}:00 ET → ` +
          `HK ${formatInTimeZone(fake, HK, 'yyyy-MM-dd HH:mm')}`
      );
    },
    clearFakeDate() {
      window.__orbFakeNow = null;
      window.dispatchEvent(new Event('orb:fake-now-changed'));
      console.log('[orb dev] cleared fake date, using real time.');
    }
  };

  window.__orbDev = api;
  // eslint-disable-next-line no-console
  console.log(
    '[orb dev] ready. Try:\n' +
      '  __orbDev.seedLossStreak(3)             // 连亏弹窗\n' +
      '  __orbDev.seedDailyLoss(150)            // 冷静模式\n' +
      '  __orbDev.seedMonthlyDrawdown(12)       // 月度回撤 banner\n' +
      '  __orbDev.clearTrades()                 // 清空交易\n' +
      '  __orbDev.setFakeDate("2026-11-26")     // 模拟 Thanksgiving\n' +
      '  __orbDev.setFakeDate("2026-11-27")     // 模拟黑五半日\n' +
      '  __orbDev.setFakeDate("2026-12-24")     // 模拟平安夜半日\n' +
      '  __orbDev.setFakeDate("2026-05-25")     // 模拟 Memorial Day\n' +
      '  __orbDev.clearFakeDate()               // 恢复实时'
  );
}

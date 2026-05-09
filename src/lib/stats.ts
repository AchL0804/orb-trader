// 统计计算 —— 风控守卫和统计页都会用
// 注意：把"日"按香港时区切，因为用户在香港，关心的是 HK calendar day
// abandoned / break_even / 未结束 在大多数指标中作为"非样本"跳过
import { formatInTimeZone } from 'date-fns-tz';
import { classifyOutcome, type Trade } from '../types/trade';
import { HK } from './time';

const round2 = (x: number) => Math.round(x * 100) / 100;

/** 当日累计 P&L（按 HK 自然日） */
export function todayPnl(trades: Trade[], now: Date = new Date()): number {
  const todayHk = formatInTimeZone(now, HK, 'yyyy-MM-dd');
  return trades
    .filter((t) => t.date === todayHk && t.pnl != null)
    .reduce((sum, t) => sum + (t.pnl as number), 0);
}

/** 连续亏损笔数（从最新一笔往前数，遇到 win 即停；break_even / abandoned / 未结束都跳过） */
export function lossStreak(trades: Trade[]): number {
  const sorted = [...trades].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  let n = 0;
  for (const t of sorted) {
    const o = classifyOutcome(t);
    if (o === 'loss') n++;
    else if (o === 'win') break;
    else continue; // break_even / abandoned / 未结束 → 跳过
  }
  return n;
}

export interface MonthlyDrawdown {
  /** 回撤百分比（正数）：peak − current 占 accountUsd 的比例 */
  drawdownPct: number;
  /** 本月累计 P&L */
  cumPnl: number;
  /** 本月历史峰值 */
  peakPnl: number;
}

/** 本月最大回撤（按 HK 自然月） */
export function monthlyDrawdownPct(
  trades: Trade[],
  accountUsd: number,
  now: Date = new Date()
): MonthlyDrawdown {
  const monthHk = formatInTimeZone(now, HK, 'yyyy-MM');
  const monthTrades = trades
    .filter((t) => t.date.startsWith(monthHk) && t.pnl != null)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  let cum = 0;
  let peak = 0;
  for (const t of monthTrades) {
    cum += t.pnl as number;
    if (cum > peak) peak = cum;
  }
  const drawdown = peak - cum; // 正数
  const pct = accountUsd > 0 ? (drawdown / accountUsd) * 100 : 0;
  return { drawdownPct: pct, cumPnl: cum, peakPnl: peak };
}

// ────────────── M5 统计指标 ──────────────

export interface OverviewStats {
  totalTrades: number;
  closedTrades: number; // win + loss + break_even + abandoned
  wins: number;
  losses: number;
  breakEven: number;
  abandoned: number;

  /** wins / (wins + losses)；若分母 0 → null */
  winRate: number | null;

  totalPnlUsd: number;
  totalPnlHkd: number;

  /** winRate × avgWin + (1 - winRate) × avgLoss；负 = 期望亏损 */
  expectancyUsd: number | null;

  avgWin: number;     // 盈利交易的平均（≥ 0）
  avgLoss: number;    // 亏损交易的平均（≤ 0）
  bestTrade: number;  // 最佳单笔
  worstTrade: number; // 最差单笔

  /** sum(wins) / |sum(losses)|；无亏损 → null（无意义） */
  profitFactor: number | null;

  maxWinStreak: number;
  maxLossStreak: number;
  /** 当前从最新一笔往前数：>0 连胜，<0 连亏，0 没有有效连续 */
  currentStreak: number;
}

export function computeOverview(trades: Trade[], hkdRate: number): OverviewStats {
  let wins = 0;
  let losses = 0;
  let breakEven = 0;
  let abandoned = 0;
  let totalPnl = 0;
  let sumWin = 0;
  let sumLoss = 0;
  let best = -Infinity;
  let worst = Infinity;
  let curWinStreak = 0;
  let curLossStreak = 0;
  let maxWinStreak = 0;
  let maxLossStreak = 0;

  const sorted = [...trades].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );

  for (const t of sorted) {
    const o = classifyOutcome(t);
    if (o == null) continue; // 未结束 跳过
    if (t.pnl != null) totalPnl += t.pnl;

    if (o === 'win') {
      wins++;
      const p = t.pnl ?? 0;
      sumWin += p;
      if (p > best) best = p;
      curWinStreak++;
      curLossStreak = 0;
      if (curWinStreak > maxWinStreak) maxWinStreak = curWinStreak;
    } else if (o === 'loss') {
      losses++;
      const p = t.pnl ?? 0;
      sumLoss += p;
      if (p < worst) worst = p;
      curLossStreak++;
      curWinStreak = 0;
      if (curLossStreak > maxLossStreak) maxLossStreak = curLossStreak;
    } else if (o === 'break_even') {
      breakEven++;
      // streak 既不增长也不重置（按"没有输赢"处理）
    } else if (o === 'abandoned') {
      abandoned++;
      // 同上
    }
  }

  const closedTrades = wins + losses + breakEven + abandoned;
  const wlBase = wins + losses;
  const winRate = wlBase > 0 ? wins / wlBase : null;
  const avgWin = wins > 0 ? sumWin / wins : 0;
  const avgLoss = losses > 0 ? sumLoss / losses : 0;
  const expectancyUsd =
    winRate != null ? winRate * avgWin + (1 - winRate) * avgLoss : null;
  const profitFactor = losses > 0 ? sumWin / Math.abs(sumLoss) : null;

  // 当前 streak：从最新一笔往前
  let currentStreak = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const o = classifyOutcome(sorted[i]);
    if (o == null || o === 'break_even' || o === 'abandoned') continue;
    if (currentStreak === 0) {
      currentStreak = o === 'win' ? 1 : -1;
    } else if (currentStreak > 0 && o === 'win') {
      currentStreak++;
    } else if (currentStreak < 0 && o === 'loss') {
      currentStreak--;
    } else {
      break;
    }
  }

  return {
    totalTrades: trades.length,
    closedTrades,
    wins,
    losses,
    breakEven,
    abandoned,
    winRate,
    totalPnlUsd: round2(totalPnl),
    totalPnlHkd: round2(totalPnl * hkdRate),
    expectancyUsd: expectancyUsd != null ? round2(expectancyUsd) : null,
    avgWin: round2(avgWin),
    avgLoss: round2(avgLoss),
    bestTrade: best === -Infinity ? 0 : round2(best),
    worstTrade: worst === Infinity ? 0 : round2(worst),
    profitFactor: profitFactor != null ? round2(profitFactor) : null,
    maxWinStreak,
    maxLossStreak,
    currentStreak
  };
}

export interface MonthlyPoint {
  month: string;        // YYYY-MM
  monthLabel: string;   // "5 月"
  count: number;
  pnl: number;
  cumulative: number;   // 本月末累计
  wins: number;
  losses: number;
}

function monthLabelFor(yearMonth: string): string {
  const [, mm] = yearMonth.split('-');
  return `${parseInt(mm, 10)} 月`;
}

/** 月度系列 —— 按 trade.date 的 YYYY-MM 分桶（HK 自然月） */
export function computeMonthlySeries(trades: Trade[]): MonthlyPoint[] {
  const map = new Map<string, MonthlyPoint>();
  const sorted = [...trades].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );

  for (const t of sorted) {
    const o = classifyOutcome(t);
    if (o == null) continue;
    if (t.pnl == null) continue;

    const month = t.date.slice(0, 7);
    let p = map.get(month);
    if (!p) {
      p = {
        month,
        monthLabel: monthLabelFor(month),
        count: 0,
        pnl: 0,
        cumulative: 0,
        wins: 0,
        losses: 0
      };
      map.set(month, p);
    }
    p.count++;
    p.pnl += t.pnl;
    if (o === 'win') p.wins++;
    else if (o === 'loss') p.losses++;
  }

  const points = Array.from(map.values()).sort((a, b) =>
    a.month.localeCompare(b.month)
  );

  let cum = 0;
  for (const p of points) {
    cum += p.pnl;
    p.pnl = round2(p.pnl);
    p.cumulative = round2(cum);
  }
  return points;
}

export interface SymbolStats {
  symbol: string;
  count: number; // win + loss + break_even（abandoned 排除）
  wins: number;
  losses: number;
  pnl: number;
  winRate: number | null;
}

/** 按标的统计 —— abandoned 排除（它们不代表"对该标的"交易） */
export function computePerSymbol(trades: Trade[]): SymbolStats[] {
  const map = new Map<string, SymbolStats>();
  for (const t of trades) {
    const o = classifyOutcome(t);
    if (o == null || o === 'abandoned') continue;
    let s = map.get(t.symbol);
    if (!s) {
      s = {
        symbol: t.symbol,
        count: 0,
        wins: 0,
        losses: 0,
        pnl: 0,
        winRate: null
      };
      map.set(t.symbol, s);
    }
    s.count++;
    s.pnl += t.pnl ?? 0;
    if (o === 'win') s.wins++;
    else if (o === 'loss') s.losses++;
  }
  for (const s of map.values()) {
    const wlBase = s.wins + s.losses;
    s.winRate = wlBase > 0 ? s.wins / wlBase : null;
    s.pnl = round2(s.pnl);
  }
  return Array.from(map.values()).sort((a, b) => b.pnl - a.pnl);
}

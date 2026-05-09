// 交易记录的核心类型定义

export type Direction = 'long' | 'short';

export type ExitReason =
  | 'stop_loss'
  | 'take_profit'
  | 'manual'
  | 'eod'
  | 'abandoned'  // 看到信号但没进场（决策卡红色 / 价格跑掉等）
  | 'none';

export type TradeOutcome = 'win' | 'loss' | 'break_even' | 'abandoned';

export interface Trade {
  id: string;
  date: string; // ISO date (YYYY-MM-DD)

  // —— 计划阶段（来自计算器） ——
  symbol: string;
  direction: Direction;
  orHigh: number;
  orLow: number;
  breakoutPrice: number;
  plannedEntry: number;
  plannedStop: number;
  plannedTarget: number;
  plannedShares: number;
  plannedRisk: number; // USD，1R 金额

  // —— 执行阶段（事后补录；abandoned 时全部为空） ——
  actualEntry?: number;
  actualExit?: number;
  actualShares?: number;
  exitReason?: ExitReason;
  pnl?: number; // USD（abandoned 时为 0）

  // —— 元信息 ——
  emotionNote?: string;
  marketNote?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * 判断交易结果。规则：
 *   - 没有 exitReason（或 'none'）→ 未结束（返回 null）
 *   - exitReason === 'abandoned' → 'abandoned'，不计胜率
 *   - 其它 reason 但 pnl 缺失 → 也视为未结束
 *   - pnl 为 0（< 1e-6） → 'break_even'
 *   - pnl > 0 → 'win'，< 0 → 'loss'
 */
export function classifyOutcome(t: Trade): TradeOutcome | null {
  if (!t.exitReason || t.exitReason === 'none') return null;
  if (t.exitReason === 'abandoned') return 'abandoned';
  if (t.pnl == null) return null;
  if (Math.abs(t.pnl) < 1e-6) return 'break_even';
  return t.pnl > 0 ? 'win' : 'loss';
}

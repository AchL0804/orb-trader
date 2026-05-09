// 把计算器当前的 ORBPlan 打包成 Trade 记录
// 仅写入计划字段；实际入场/出场/盈亏由用户在日记里事后补录
import { formatInTimeZone } from 'date-fns-tz';
import type { ORBPlan } from './orb';
import type { Trade } from '../types/trade';
import { HK } from './time';

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `t-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function buildTradeFromPlan(
  symbol: string,
  orHigh: number | '',
  orLow: number | '',
  plan: ORBPlan
): Trade | null {
  if (plan.signal === 'none' || plan.direction === null || plan.shares === 0) {
    return null;
  }
  const now = new Date().toISOString();
  const dateHk = formatInTimeZone(new Date(), HK, 'yyyy-MM-dd');
  return {
    id: newId(),
    date: dateHk,
    symbol,
    direction: plan.direction,
    orHigh: typeof orHigh === 'number' ? orHigh : 0,
    orLow: typeof orLow === 'number' ? orLow : 0,
    breakoutPrice: plan.entry,
    plannedEntry: plan.entry,
    plannedStop: plan.stop,
    plannedTarget: plan.target,
    plannedShares: plan.shares,
    plannedRisk: plan.actualRiskUsd, // 已经按现金账户上限截断后的实际风险
    createdAt: now,
    updatedAt: now
  };
}

/** 自动盈亏：long 是 (exit-entry)*shares，short 反之；任何字段缺失返回 null */
export function computePnl(t: {
  direction: 'long' | 'short';
  actualEntry?: number;
  actualExit?: number;
  actualShares?: number;
}): number | null {
  if (
    t.actualEntry == null ||
    t.actualExit == null ||
    t.actualShares == null ||
    !Number.isFinite(t.actualEntry) ||
    !Number.isFinite(t.actualExit) ||
    !Number.isFinite(t.actualShares)
  ) {
    return null;
  }
  const sign = t.direction === 'long' ? 1 : -1;
  const raw = sign * (t.actualExit - t.actualEntry) * t.actualShares;
  return Math.round(raw * 100) / 100;
}

// ORB 计算核心：纯函数，无副作用，方便单测
// 1R 定义：|入场价 - 止损价|（行业标准）
// 入场价：突破收盘价
// 止损价：long → orLow；short → orHigh

import type { Direction } from '../types/trade';

export type Signal = 'long' | 'short' | 'none';

export interface ORBInput {
  accountUsd: number;
  riskPercent: number;     // 例如 1.0 表示 1%
  rewardRatio: number;     // 例如 2.0 表示 2R 止盈
  orHigh: number;
  orLow: number;
  breakoutPrice: number;
  hkdRate: number;         // 例如 7.85
}

export interface ORBPlan {
  signal: Signal;
  direction: Direction | null;
  entry: number;
  stop: number;
  target: number;
  riskPerShare: number;     // 1R / share
  rewardPerShare: number;   // RR * 1R / share
  shares: number;
  plannedRiskUsd: number;   // account * risk%
  actualRiskUsd: number;    // shares * riskPerShare（向下取整后）
  actualRewardUsd: number;  // shares * rewardPerShare
  riskHkd: number;
  rewardHkd: number;
  notional: number;         // shares * entry
  warnings: string[];
}

/** 实时方向判断：纯函数，给输入区显示"做多/做空/暂无信号"用 */
export function detectSignal(orHigh: number, orLow: number, breakoutPrice: number): Signal {
  if (
    !Number.isFinite(orHigh) ||
    !Number.isFinite(orLow) ||
    !Number.isFinite(breakoutPrice)
  ) {
    return 'none';
  }
  if (orHigh <= orLow) return 'none';
  if (breakoutPrice > orHigh) return 'long';
  if (breakoutPrice < orLow) return 'short';
  return 'none';
}

const EMPTY_PLAN: ORBPlan = {
  signal: 'none',
  direction: null,
  entry: 0,
  stop: 0,
  target: 0,
  riskPerShare: 0,
  rewardPerShare: 0,
  shares: 0,
  plannedRiskUsd: 0,
  actualRiskUsd: 0,
  actualRewardUsd: 0,
  riskHkd: 0,
  rewardHkd: 0,
  notional: 0,
  warnings: []
};

export function computePlan(input: ORBInput): ORBPlan {
  const sig = detectSignal(input.orHigh, input.orLow, input.breakoutPrice);

  // 输入校验
  if (
    sig === 'none' ||
    !Number.isFinite(input.accountUsd) ||
    input.accountUsd <= 0 ||
    !Number.isFinite(input.riskPercent) ||
    input.riskPercent <= 0 ||
    !Number.isFinite(input.rewardRatio) ||
    input.rewardRatio <= 0
  ) {
    return { ...EMPTY_PLAN, signal: sig };
  }

  const direction: Direction = sig === 'long' ? 'long' : 'short';
  const entry = input.breakoutPrice;
  const stop = direction === 'long' ? input.orLow : input.orHigh;
  // 价格按 sub-cent (4 位小数) 取整，消除浮点误差导致股数差 1 的问题
  const round4 = (x: number) => Math.round(x * 10000) / 10000;
  const riskPerShare = round4(Math.abs(entry - stop));
  const rewardPerShare = round4(riskPerShare * input.rewardRatio);
  const target = round4(
    direction === 'long' ? entry + rewardPerShare : entry - rewardPerShare
  );

  const plannedRiskUsd = input.accountUsd * (input.riskPercent / 100);
  // 先按风险预算算出"理想股数"
  const idealShares =
    riskPerShare > 0 ? Math.floor(plannedRiskUsd / riskPerShare) : 0;
  // 再用现金账户上限截断（notional ≤ accountUsd）
  const maxByCash = entry > 0 ? Math.floor(input.accountUsd / entry) : 0;
  const shares = Math.min(idealShares, maxByCash);
  const notionalCapped = idealShares > maxByCash;

  const actualRiskUsd = shares * riskPerShare;
  const actualRewardUsd = shares * rewardPerShare;
  const notional = shares * entry;

  const warnings: string[] = [];
  if (shares === 0 && riskPerShare > 0) {
    warnings.push(
      '单笔风险预算 < 单股风险，无法买入；考虑提高账户或缩小止损距离'
    );
  }
  if (notionalCapped) {
    warnings.push(
      `按现金账户上限截断（理想 ${idealShares} 股 → 实际 ${shares} 股），实际风险低于目标`
    );
  }
  if (riskPerShare / entry > 0.05) {
    warnings.push('止损距离 > 入场价 5%，OR 范围异常宽，谨慎入场');
  }

  return {
    signal: sig,
    direction,
    entry,
    stop,
    target,
    riskPerShare,
    rewardPerShare,
    shares,
    plannedRiskUsd,
    actualRiskUsd,
    actualRewardUsd,
    riskHkd: actualRiskUsd * input.hkdRate,
    rewardHkd: actualRewardUsd * input.hkdRate,
    notional,
    warnings
  };
}

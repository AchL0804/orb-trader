// 自适应入场决策 —— 纯函数，无 UI 依赖
//
// 决策树：
//   1. 实际价穿过止损         → 红（已无效）
//   2. |slippage| > ceiling   → 红（远超容忍）
//      或回踩 > ceiling       → 红（突破失败）
//      或 actualR > maxR      → 红（结构恶化）
//   3. tolerance < |slippage| ≤ ceiling → 黄（限价 / 等回撤）
//   4. else                   → 绿（市价）
//
// 滑点定义（带符号 → 正值表示对自己不利）：
//   long : (actual - entry) / entry × 100
//   short: (entry - actual) / entry × 100
//
// 实际风险倍数 (R)：
//   actualRiskPerShare / plannedRiskPerShare
//   即 |actual - stop| 相对 |entry - stop| 的比例。
//   > 1 表示价格已远离止损，结构变差；超过 maxRiskMultiple 拉响警报。
//
// 仓位重算：
//   shares = floor(plannedRiskBudget / actualRiskPerShare)
//   再用现金账户上限 (notional ≤ accountUsd) 截断。

import type { ORBPlan } from './orb';

export type Decision = 'green' | 'yellow' | 'red';

export type Action =
  | 'market_long'
  | 'market_short'
  | 'limit_long'
  | 'limit_short'
  | 'abort'
  | 'invalid';

export interface DecisionInput {
  plan: ORBPlan;
  actualPrice: number;
  accountUsd: number;
  hkdRate: number;
  slippageTolerancePct: number; // 例 0.3
  yellowCeilingPct: number;      // 例 0.5
  maxRiskMultiple: number;       // 例 2.0
}

export interface DecisionResult {
  decision: Decision;
  action: Action;
  actionLabel: string;     // 卡片大字
  detailLabel?: string;    // 副标提示

  slippageSigned: number;  // %，正 = 不利
  slippageAbs: number;
  isPullback: boolean;     // 回踩超过 tolerance

  actualEntry: number;
  actualRiskPerShare: number;
  actualShares: number;
  actualRiskUsd: number;
  actualRiskHkd: number;
  actualRiskMultiple: number; // 倍数：> 1 是恶化
  notionalCapped: boolean;

  limitPrice?: number;
  invalidated: boolean;
  reasons: string[];   // 红色：放弃原因
  warnings: string[];  // 黄色信息 / 仓位上限提示
}

const round4 = (x: number) => Math.round(x * 10000) / 10000;
const round2 = (x: number) => Math.round(x * 100) / 100;

function emptyResult(reason: string): DecisionResult {
  return {
    decision: 'red',
    action: 'invalid',
    actionLabel: '需要有效的 ORB 计划',
    slippageSigned: 0,
    slippageAbs: 0,
    isPullback: false,
    actualEntry: 0,
    actualRiskPerShare: 0,
    actualShares: 0,
    actualRiskUsd: 0,
    actualRiskHkd: 0,
    actualRiskMultiple: 0,
    notionalCapped: false,
    invalidated: false,
    reasons: [reason],
    warnings: []
  };
}

export function decide(input: DecisionInput): DecisionResult {
  const {
    plan,
    actualPrice,
    accountUsd,
    hkdRate,
    slippageTolerancePct,
    yellowCeilingPct,
    maxRiskMultiple
  } = input;

  if (plan.signal === 'none' || plan.shares === 0) {
    return emptyResult('请先输入 OR 和突破收盘价');
  }
  if (!Number.isFinite(actualPrice) || actualPrice <= 0) {
    return emptyResult('请输入当前实际市价');
  }

  // 1) 已穿过止损 → 已无效
  const invalidated =
    plan.direction === 'long' ? actualPrice <= plan.stop : actualPrice >= plan.stop;
  if (invalidated) {
    return {
      ...emptyResult(''),
      decision: 'red',
      action: 'invalid',
      actionLabel: '✗ 已无效，价格穿过止损',
      detailLabel: '今日不交易',
      actualEntry: actualPrice,
      invalidated: true,
      reasons: [
        `实际市价 ${actualPrice.toFixed(2)} 已${
          plan.direction === 'long' ? '跌破' : '突破'
        }止损位 ${plan.stop.toFixed(2)}`
      ]
    };
  }

  // 2) 滑点（带符号：正 = 不利）
  const slippageSigned =
    plan.direction === 'long'
      ? ((actualPrice - plan.entry) / plan.entry) * 100
      : ((plan.entry - actualPrice) / plan.entry) * 100;
  const slippageAbs = Math.abs(slippageSigned);
  const isPullback = slippageSigned < -slippageTolerancePct;

  // 3) 仓位重算
  const actualRiskPerShare = round4(Math.abs(actualPrice - plan.stop));
  const actualRiskMultiple =
    plan.riskPerShare > 0 ? actualRiskPerShare / plan.riskPerShare : 0;
  const budget = plan.plannedRiskUsd;

  let actualShares =
    actualRiskPerShare > 0 ? Math.floor(budget / actualRiskPerShare) : 0;
  // 现金账户上限：notional ≤ account
  const maxByCash = Math.floor(accountUsd / actualPrice);
  let notionalCapped = false;
  if (actualShares > maxByCash) {
    actualShares = maxByCash;
    notionalCapped = true;
  }
  const actualRiskUsd = round2(actualShares * actualRiskPerShare);
  const actualRiskHkd = actualRiskUsd * hkdRate;

  // 4) 决策
  let decision: Decision = 'green';
  const reasons: string[] = [];
  const warnings: string[] = [];

  // 红
  if (slippageAbs > yellowCeilingPct) {
    decision = 'red';
    if (slippageSigned > 0) {
      reasons.push(
        `滑点 ${slippageAbs.toFixed(2)}% 已超 ${yellowCeilingPct}% 上限`
      );
    } else {
      reasons.push(
        `回踩 ${slippageAbs.toFixed(2)}% 超过 ${yellowCeilingPct}%，突破可能失败`
      );
    }
  }
  if (actualRiskMultiple > maxRiskMultiple) {
    decision = 'red';
    reasons.push(
      `实际单股风险 ${actualRiskMultiple.toFixed(2)}R > ${maxRiskMultiple}R 上限`
    );
  }

  // 黄
  if (decision !== 'red' && slippageAbs > slippageTolerancePct) {
    decision = 'yellow';
    if (slippageSigned > 0) {
      warnings.push(
        `滑点 ${slippageAbs.toFixed(2)}%，超过 ${slippageTolerancePct}% 容忍`
      );
    } else {
      warnings.push(
        `回踩 ${slippageAbs.toFixed(2)}%，突破未确认`
      );
    }
  }

  if (notionalCapped) {
    warnings.push('仓位被现金账户余额上限约束');
  }

  // 5) 行动
  let action: Action;
  let actionLabel: string;
  let detailLabel: string | undefined;
  let limitPrice: number | undefined;

  if (decision === 'red') {
    action = 'abort';
    actionLabel = '✗ 放弃这次交易';
    detailLabel = '今日不交易';
  } else if (decision === 'yellow') {
    if (isPullback) {
      // 回踩 → 挂在突破价等回穿
      limitPrice = round2(plan.entry);
      action = plan.direction === 'long' ? 'limit_long' : 'limit_short';
      actionLabel = `⚠ 限价${plan.direction === 'long' ? '买入' : '做空'} $${limitPrice.toFixed(2)}`;
      detailLabel = '回踩中，等突破价回穿后成交';
    } else {
      // 不利滑点 → 限价挂在容忍上限
      const tol = slippageTolerancePct / 100;
      limitPrice = round2(
        plan.direction === 'long'
          ? plan.entry * (1 + tol)
          : plan.entry * (1 - tol)
      );
      action = plan.direction === 'long' ? 'limit_long' : 'limit_short';
      actionLabel = `⚠ 限价${plan.direction === 'long' ? '买入' : '做空'} $${limitPrice.toFixed(2)}`;
      detailLabel = '5 分钟不成交就放弃';
    }
  } else {
    action = plan.direction === 'long' ? 'market_long' : 'market_short';
    const verb = plan.direction === 'long' ? '买入' : '做空';
    actionLabel = `✓ 立即市价${verb} ${actualShares} 股`;
    detailLabel =
      slippageAbs < 0.05
        ? '滑点几乎为零'
        : `滑点 ${slippageSigned >= 0 ? '+' : '−'}${slippageAbs.toFixed(2)}%`;
  }

  return {
    decision,
    action,
    actionLabel,
    detailLabel,
    slippageSigned,
    slippageAbs,
    isPullback,
    actualEntry: actualPrice,
    actualRiskPerShare,
    actualShares,
    actualRiskUsd,
    actualRiskHkd,
    actualRiskMultiple,
    notionalCapped,
    limitPrice,
    invalidated: false,
    reasons,
    warnings
  };
}

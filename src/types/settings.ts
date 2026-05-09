// 全局设置

export type KellyFraction = 'full' | 'half' | 'quarter';

export type BayesianPrior = 'conservative' | 'neutral' | 'optimistic';

/** 三种先验对应的 Beta(α, β) */
export const PRIOR_PARAMS: Record<BayesianPrior, { alpha: number; beta: number; label: string }> = {
  conservative: { alpha: 1, beta: 2, label: '保守 Beta(1, 2)' },
  neutral: { alpha: 1, beta: 1, label: '中性 Beta(1, 1)' },
  optimistic: { alpha: 2, beta: 1, label: '乐观 Beta(2, 1)' }
};

export interface AppSettings {
  /** 账户资金（USD） */
  accountUsd: number;
  /** 每笔风险 % */
  riskPercent: number;
  /** 盈亏比 */
  rewardRatio: number;

  // —— 自适应入场决策阈值 ——
  /** 绿色容忍度（%）—— 偏离 ≤ 此值且实际风险 ≤ maxRiskMultiple → 绿 */
  slippageTolerancePct: number;
  /** 黄色上限（%）—— 偏离介于 (slippageTolerancePct, yellowCeilingPct] → 黄 */
  yellowCeilingPct: number;
  /** 实际风险倍数上限 —— 超过即红 */
  maxRiskMultiple: number;

  /** USD → HKD 汇率 */
  hkdRate: number;

  /** Kelly 默认系数 */
  kellyFraction: KellyFraction;

  /** Bayesian 先验（保守/中性/乐观） */
  bayesianPrior: BayesianPrior;

  /** 单日亏损达此 % 触发冷静模式 */
  cooldownDailyLossPct: number;
  /** 月度回撤达此 % 触发警告 */
  monthlyDrawdownAlertPct: number;

  /** 上次使用的标的 */
  lastSymbol: string;
  /** 上次备份时间，用于检测数据丢失提示 */
  lastBackupAt?: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  accountUsd: 6000,
  riskPercent: 1,
  rewardRatio: 2,
  slippageTolerancePct: 0.3,
  yellowCeilingPct: 0.5,
  maxRiskMultiple: 2.0,
  hkdRate: 7.85,
  kellyFraction: 'half',
  bayesianPrior: 'neutral',
  cooldownDailyLossPct: 2,
  monthlyDrawdownAlertPct: 10,
  lastSymbol: 'QQQ'
};

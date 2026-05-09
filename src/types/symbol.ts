// 标的预设

export interface SymbolPreset {
  symbol: string;
  /** 显示名称 / 备注（可选） */
  name?: string;
  /** 默认风险占账户百分比 */
  defaultRiskPercent: number;
  /** 默认盈亏比 */
  defaultRR: number;
  /** 用户自定义添加的标的 */
  custom?: boolean;
}

export const DEFAULT_SYMBOLS: SymbolPreset[] = [
  { symbol: 'QQQ', defaultRiskPercent: 1.0, defaultRR: 2.0 },
  { symbol: 'TQQQ', defaultRiskPercent: 0.7, defaultRR: 2.0 },
  { symbol: 'SPY', defaultRiskPercent: 1.0, defaultRR: 2.0 },
  { symbol: 'AAPL', defaultRiskPercent: 1.0, defaultRR: 2.0 },
  { symbol: 'MSFT', defaultRiskPercent: 1.0, defaultRR: 2.0 },
  { symbol: 'TSLA', defaultRiskPercent: 0.7, defaultRR: 2.0 },
  { symbol: 'NVDA', defaultRiskPercent: 0.8, defaultRR: 2.0 },
  { symbol: 'SOXL', defaultRiskPercent: 0.7, defaultRR: 2.0 }
];

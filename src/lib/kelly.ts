// Kelly 仓位公式
//
// 全凯利分数：f* = (p × b − q) / b
//   p = 胜率
//   q = 1 − p
//   b = avg_win / |avg_loss|（赔率）
//
// f* 是"占账户的多少比例作为单笔风险"。
// f* < 0 表示当前样本下负期望，不建议加仓。
// f* 不能超过 1（理论上等于 1 是 all-in，实操禁止）。

export interface KellyResult {
  /** 全凯利分数 */
  f: number;
  /** 赔率 b */
  b: number;
  /** 边际优势 p×b - q（> 0 表示正期望） */
  edge: number;
}

export function computeKelly(
  p: number,
  avgWin: number,
  avgLoss: number
): KellyResult | null {
  if (!Number.isFinite(p) || p <= 0 || p >= 1) return null;
  if (avgWin <= 0) return null;
  if (avgLoss >= 0) return null; // 没有亏损样本就没有 b
  const b = avgWin / Math.abs(avgLoss);
  const q = 1 - p;
  const edge = p * b - q;
  const f = edge / b;
  return { f, b, edge };
}

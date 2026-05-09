// Beta-Binomial 共轭后验
// 不引入 jStat，自己实现 logGamma + 正则化不完全 Beta + 二分求逆
//
// 数学：
//   先验 Beta(α₀, β₀)，观测 wins / losses
//   后验 Beta(α₀ + wins, β₀ + losses)
//   均值 = α / (α + β)
//   95% CI = [I⁻¹(0.025; α, β),  I⁻¹(0.975; α, β)]
//
// I_x(a, b) 是正则化不完全 Beta 函数 = Beta CDF
// 实现参考 Numerical Recipes 的 betacf（连分式）

// —— logGamma：Lanczos 近似 ——
function logGamma(x: number): number {
  const c = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109526572012,
    9.9843695780195716e-6,
    1.5056327351493116e-7
  ];
  const g = 7;
  if (x < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  }
  const xm = x - 1;
  let a = c[0];
  const t = xm + g + 0.5;
  for (let i = 1; i < g + 2; i++) {
    a += c[i] / (xm + i);
  }
  return 0.5 * Math.log(2 * Math.PI) + (xm + 0.5) * Math.log(t) - t + Math.log(a);
}

function logBeta(a: number, b: number): number {
  return logGamma(a) + logGamma(b) - logGamma(a + b);
}

// —— 正则化不完全 Beta：连分式（Lentz 法） ——
function betacf(x: number, a: number, b: number): number {
  const MAXIT = 200;
  const EPS = 3e-7;
  const FPMIN = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

export function betaCDF(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) -
      logGamma(a) -
      logGamma(b) +
      a * Math.log(x) +
      b * Math.log(1 - x)
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(x, a, b)) / a;
  }
  return 1 - (bt * betacf(1 - x, b, a)) / b;
}

/** 反函数：求 x 使 I_x(a, b) = p */
export function betaInv(p: number, a: number, b: number): number {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  let lo = 1e-9;
  let hi = 1 - 1e-9;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    const cdf = betaCDF(mid, a, b);
    if (cdf < p) lo = mid;
    else hi = mid;
    if (hi - lo < 1e-7) break;
  }
  return (lo + hi) / 2;
}

/** Beta 概率密度函数 */
export function betaPDF(x: number, a: number, b: number): number {
  if (x <= 0 || x >= 1) return 0;
  return Math.exp(
    (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logBeta(a, b)
  );
}

// —— 业务接口 ——
export interface PosteriorStats {
  alpha: number;
  beta: number;
  mean: number;        // 均值
  ciLower: number;     // 95% CI 下界
  ciUpper: number;     // 95% CI 上界
}

export function posteriorStats(
  wins: number,
  losses: number,
  priorAlpha: number,
  priorBeta: number
): PosteriorStats {
  const alpha = priorAlpha + wins;
  const beta = priorBeta + losses;
  return {
    alpha,
    beta,
    mean: alpha / (alpha + beta),
    ciLower: betaInv(0.025, alpha, beta),
    ciUpper: betaInv(0.975, alpha, beta)
  };
}

export interface PdfPoint {
  x: number;
  y: number;
}

/** 离散化后验 PDF 用于绘图（默认 100 段） */
export function betaPDFPoints(a: number, b: number, n = 100): PdfPoint[] {
  const points: PdfPoint[] = [];
  for (let i = 0; i <= n; i++) {
    const x = i / n;
    points.push({ x, y: betaPDF(x, a, b) });
  }
  return points;
}

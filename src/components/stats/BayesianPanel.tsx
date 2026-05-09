// 贝叶斯胜率面板：后验均值 + 95% CI + 密度图
import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis
} from 'recharts';
import { useSettings } from '../../hooks/useSettings';
import { useTrades } from '../../hooks/useTrades';
import { betaPDFPoints, posteriorStats } from '../../lib/bayesian';
import { computeOverview } from '../../lib/stats';
import { PRIOR_PARAMS } from '../../types/settings';

const SAMPLE_THRESHOLD = 5;
const RELIABILITY_THRESHOLD = 50; // 学术常用：50 笔以下 CI 太宽，不宜据此调策略
const LOW_CI_BOUND = 0.4;

export default function BayesianPanel() {
  const { trades } = useTrades();
  const [settings] = useSettings();

  const stats = useMemo(
    () => computeOverview(trades, settings.hkdRate),
    [trades, settings.hkdRate]
  );
  const prior = PRIOR_PARAMS[settings.bayesianPrior];

  const post = useMemo(
    () => posteriorStats(stats.wins, stats.losses, prior.alpha, prior.beta),
    [stats.wins, stats.losses, prior.alpha, prior.beta]
  );
  const pdf = useMemo(
    () => betaPDFPoints(post.alpha, post.beta, 80),
    [post.alpha, post.beta]
  );

  const sample = stats.wins + stats.losses;
  const insufficient = sample < SAMPLE_THRESHOLD;
  const lowerUnsafe = sample > 0 && post.ciLower < LOW_CI_BOUND;

  return (
    <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-[10px] uppercase tracking-wider text-white/55">
          贝叶斯胜率
        </h3>
        <span className="text-[10px] text-white/40">{prior.label}</span>
      </div>

      {sample === 0 ? (
        <p className="text-white/40 text-sm py-6 text-center">
          尚无已结束的输/赢样本
        </p>
      ) : (
        <>
          {sample >= SAMPLE_THRESHOLD && sample < RELIABILITY_THRESHOLD && (
            <div className="bg-accent/[0.06] border border-accent/30 rounded-xl px-3 py-2 mb-3 text-xs leading-snug flex gap-2 items-start">
              <svg
                viewBox="0 0 16 16"
                className="w-3.5 h-3.5 mt-0.5 flex-none text-accent"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
                strokeLinecap="round"
              >
                <path d="M2 13V8M6 13V5M10 13V9M14 13V3M2 13h12" />
              </svg>
              <div className="text-accent/95">
                <strong>{sample} 笔样本，CI 宽度 {((post.ciUpper - post.ciLower) * 100).toFixed(1)}%</strong>
                <p className="text-accent/80 mt-0.5">
                  建议至少 {RELIABILITY_THRESHOLD} 笔后再据此调整策略
                </p>
              </div>
            </div>
          )}
          <div>
            <div className="text-[10px] text-white/45 uppercase tracking-wider">
              后验均值
            </div>
            <div className="text-3xl font-bold num leading-tight text-accent">
              {(post.mean * 100).toFixed(1)}%
            </div>
            <div className="text-xs text-white/55 num mt-0.5">
              95% CI [{(post.ciLower * 100).toFixed(1)}%,{' '}
              {(post.ciUpper * 100).toFixed(1)}%]
            </div>
          </div>

          {/* Density chart */}
          <div className="h-32 mt-3 -ml-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={pdf}
                margin={{ top: 5, right: 6, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="postFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#2563eb" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <XAxis
                  type="number"
                  dataKey="x"
                  domain={[0, 1]}
                  ticks={[0, 0.25, 0.5, 0.75, 1]}
                  tickFormatter={(v) => `${Math.round(v * 100)}%`}
                  tick={{ fill: 'rgba(255,255,255,0.55)', fontSize: 10 }}
                  stroke="rgba(255,255,255,0.18)"
                  tickLine={false}
                />
                <YAxis hide domain={[0, 'dataMax']} />
                <ReferenceArea
                  x1={post.ciLower}
                  x2={post.ciUpper}
                  fill="#2563eb"
                  fillOpacity={0.18}
                />
                <ReferenceLine
                  x={0.5}
                  stroke="rgba(255,255,255,0.22)"
                  strokeDasharray="3 3"
                />
                <ReferenceLine x={post.mean} stroke="#ef4444" strokeWidth={1.5} />
                <Area
                  dataKey="y"
                  type="monotone"
                  stroke="#2563eb"
                  strokeWidth={1.5}
                  fill="url(#postFill)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between text-[10px] text-white/40 px-1 -mt-1">
            <span className="flex items-center gap-1">
              <span className="w-3 h-2 bg-accent/30 inline-block rounded-sm" />{' '}
              CI
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 bg-bad inline-block" /> 均值
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-0.5 border-t border-dashed border-white/30 inline-block" />{' '}
              50%
            </span>
          </div>

          {/* 警告/提示 */}
          {insufficient ? (
            <div className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 mt-3 text-xs text-white/60">
              <strong>样本不足</strong>（{sample} / {SAMPLE_THRESHOLD}）
              <p className="text-white/45 mt-0.5">
                至少需 {SAMPLE_THRESHOLD} 笔已结束（赢+输）交易，CI 才有参考意义
              </p>
            </div>
          ) : (
            lowerUnsafe && (
              <div className="bg-warn/[0.08] border border-warn/30 rounded-xl px-3 py-2 mt-3 text-xs text-warn">
                <strong>
                  CI 下界 {(post.ciLower * 100).toFixed(1)}% &lt; 40%
                </strong>
                <p className="text-warn/85 mt-0.5">
                  实际胜率可能低于策略可持续阈值，复盘或减仓
                </p>
              </div>
            )
          )}

          {/* Footer */}
          <div className="text-[10px] text-white/40 mt-3 num leading-relaxed">
            先验 Beta({prior.alpha}, {prior.beta}) → 后验 Beta(
            {post.alpha.toFixed(0)}, {post.beta.toFixed(0)})
            <br />
            观测：{stats.wins} 赢 / {stats.losses} 输（abandoned 与平手不计）
          </div>
        </>
      )}
    </div>
  );
}

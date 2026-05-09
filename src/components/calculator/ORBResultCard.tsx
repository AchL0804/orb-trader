// 结果卡：分三层视觉优先级
// L1（最大）：方向 + 股数 + 入场提示
// L2（中等）：入场 / 止损 / 止盈
// L3（小字）：风险 % · USD/HKD
import type { ORBPlan } from '../../lib/orb';
import { fmtPrice, fmtUsd, fmtHkd, fmtPct } from '../../lib/format';

interface Props {
  plan: ORBPlan;
  accountUsd: number;
}

export default function ORBResultCard({ plan, accountUsd }: Props) {
  if (plan.signal === 'none' || plan.shares === 0) {
    return (
      <section className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-6">
        <div className="flex flex-col items-center text-center py-4">
          <div className="w-12 h-12 rounded-full bg-white/[0.05] flex items-center justify-center mb-3">
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-white/40" fill="none" stroke="currentColor" strokeWidth={1.6}>
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
          </div>
          <p className="text-white/65 text-sm">
            {plan.signal === 'none'
              ? '突破价仍在 OR 区间内，等待方向'
              : '风险预算无法支撑最小一股，调整参数'}
          </p>
        </div>
      </section>
    );
  }

  const isLong = plan.direction === 'long';
  const directionLabel = isLong ? '做多 · 买入' : '做空 · 做空';
  const directionColor = isLong ? 'text-ok' : 'text-bad';
  const accentBar = isLong ? 'from-ok/0 via-ok/40 to-ok/0' : 'from-bad/0 via-bad/40 to-bad/0';
  const riskPct = (plan.actualRiskUsd / accountUsd) * 100;

  return (
    <section className="bg-white/[0.04] border border-white/[0.08] rounded-2xl overflow-hidden">
      {/* 顶部细线高亮方向 */}
      <div className={`h-[2px] bg-gradient-to-r ${accentBar}`} />

      {/* L1：方向 + 股数 + 入场价 */}
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-baseline gap-2">
          <span className={`${directionColor} font-semibold text-sm tracking-wide`}>
            {directionLabel}
          </span>
          <span className="text-white/30 text-xs">@ {fmtPrice(plan.entry)}</span>
        </div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-4xl font-bold tracking-tight num">
            {plan.shares}
          </span>
          <span className="text-base text-white/65">股</span>
          <span className="ml-auto text-xs text-white/40">
            市值 {fmtUsd(plan.notional, 0)}
          </span>
        </div>
      </div>

      {/* L2：入场 / 止损 / 止盈 */}
      <div className="grid grid-cols-3 border-t border-white/[0.06]">
        <PriceCell label="入场" value={plan.entry} accent="text-white" />
        <PriceCell label="止损" value={plan.stop} accent="text-bad" border />
        <PriceCell label="止盈" value={plan.target} accent="text-ok" />
      </div>

      {/* L3：风险/盈利金额 */}
      <div className="border-t border-white/[0.06] px-5 py-3 grid grid-cols-2 gap-2 text-xs">
        <div>
          <div className="text-white/40">风险 {fmtPct(riskPct, 2)}</div>
          <div className="text-white/85 num">{fmtUsd(plan.actualRiskUsd)}</div>
          <div className="text-white/45 num">{fmtHkd(plan.riskHkd)}</div>
        </div>
        <div className="text-right">
          <div className="text-white/40">盈利目标</div>
          <div className="text-ok num">{fmtUsd(plan.actualRewardUsd)}</div>
          <div className="text-white/45 num">{fmtHkd(plan.rewardHkd)}</div>
        </div>
      </div>

      {/* 警告 */}
      {plan.warnings.length > 0 && (
        <ul className="border-t border-white/[0.06] px-5 py-2.5 space-y-1">
          {plan.warnings.map((w) => (
            <li key={w} className="text-[11px] text-warn flex gap-1.5 items-start">
              <svg viewBox="0 0 16 16" className="w-3 h-3 mt-0.5 flex-none" fill="currentColor">
                <path d="M8 1.5l7 12.5H1L8 1.5zm0 4.5v4m0 1.5v.5" stroke="#0a0e27" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PriceCell({
  label,
  value,
  accent,
  border
}: {
  label: string;
  value: number;
  accent: string;
  border?: boolean;
}) {
  return (
    <div className={`px-3 py-3 ${border ? 'border-x border-white/[0.06]' : ''}`}>
      <div className="text-[10px] uppercase tracking-wider text-white/45">{label}</div>
      <div className={`mt-0.5 text-lg font-semibold num ${accent}`}>{fmtPrice(value)}</div>
    </div>
  );
}

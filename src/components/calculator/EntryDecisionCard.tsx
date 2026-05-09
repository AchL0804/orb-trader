// 自适应入场决策卡：实际市价 + 三色行动 + 重算后的仓位
// 数字 / 颜色 200ms 过渡（transition-colors）
import { useEffect, useMemo, useRef, useState } from 'react';
import NumberInput from '../ui/NumberInput';
import { decide, type Decision } from '../../lib/decision';
import type { ORBPlan } from '../../lib/orb';
import { fmtPrice, fmtUsd, fmtHkd } from '../../lib/format';

interface Props {
  plan: ORBPlan;
  accountUsd: number;
  hkdRate: number;
  slippageTolerancePct: number;
  yellowCeilingPct: number;
  maxRiskMultiple: number;
}

const THEME: Record<Decision, { card: string; accent: string; pill: string }> = {
  green: {
    card: 'bg-ok/[0.08] border-ok/35',
    accent: 'text-ok',
    pill: 'bg-ok/15 text-ok'
  },
  yellow: {
    card: 'bg-warn/[0.08] border-warn/35',
    accent: 'text-warn',
    pill: 'bg-warn/15 text-warn'
  },
  red: {
    card: 'bg-bad/[0.08] border-bad/35',
    accent: 'text-bad',
    pill: 'bg-bad/15 text-bad'
  }
};

export default function EntryDecisionCard({
  plan,
  accountUsd,
  hkdRate,
  slippageTolerancePct,
  yellowCeilingPct,
  maxRiskMultiple
}: Props) {
  // 实际市价 —— 默认 = 突破收盘价；用户编辑后不再自动同步
  const [actualPrice, setActualPrice] = useState<number | ''>('');
  const lastSyncedEntryRef = useRef<number | null>(null);

  useEffect(() => {
    if (plan.signal === 'none' || plan.entry === 0) return;
    // 第一次或用户没有手动覆盖（当前值就是上次同步的 entry）→ 跟随同步
    if (
      lastSyncedEntryRef.current === null ||
      actualPrice === lastSyncedEntryRef.current
    ) {
      setActualPrice(plan.entry);
    }
    lastSyncedEntryRef.current = plan.entry;
    // 故意不依赖 actualPrice，避免循环
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan.entry, plan.signal]);

  const result = useMemo(() => {
    if (typeof actualPrice !== 'number') {
      return decide({
        plan,
        actualPrice: NaN,
        accountUsd,
        hkdRate,
        slippageTolerancePct,
        yellowCeilingPct,
        maxRiskMultiple
      });
    }
    return decide({
      plan,
      actualPrice,
      accountUsd,
      hkdRate,
      slippageTolerancePct,
      yellowCeilingPct,
      maxRiskMultiple
    });
  }, [
    plan,
    actualPrice,
    accountUsd,
    hkdRate,
    slippageTolerancePct,
    yellowCeilingPct,
    maxRiskMultiple
  ]);

  // 没有有效计划时不渲染整张卡（计划缺失提示由 ORBResultCard 已经给出）
  if (plan.signal === 'none' || plan.shares === 0) return null;

  const theme = THEME[result.decision];

  return (
    <section
      className={`rounded-2xl border ${theme.card} transition-colors duration-200 overflow-hidden`}
    >
      {/* 头部：标题 + 实时市价输入 */}
      <div className="px-5 pt-4 pb-4 border-b border-white/[0.06]">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-semibold text-white/55 uppercase tracking-wider">
            实际入场决策
          </h3>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${theme.pill}`}
          >
            {result.decision === 'green'
              ? 'GO'
              : result.decision === 'yellow'
                ? 'WAIT'
                : 'STOP'}
          </span>
        </div>
        <NumberInput
          label="当前实际市价"
          hint={`计划 $${plan.entry.toFixed(2)}`}
          prefix="$"
          step={0.01}
          value={actualPrice}
          onChange={setActualPrice}
          status={
            result.decision === 'green'
              ? 'ok'
              : result.decision === 'yellow'
                ? 'warn'
                : 'bad'
          }
        />
      </div>

      {/* 主行动 */}
      <div className="px-5 pt-4 pb-3">
        <div
          className={`text-2xl font-bold leading-tight tracking-tight transition-colors duration-200 ${theme.accent}`}
        >
          {result.actionLabel}
        </div>
        {result.detailLabel && (
          <div className="text-sm text-white/65 mt-1">{result.detailLabel}</div>
        )}
      </div>

      {/* 数字栅格（已无效时不显示） */}
      {!result.invalidated && (
        <div className="px-5 pb-3 grid grid-cols-3 gap-x-3 gap-y-3 text-xs border-t border-white/[0.06] pt-3">
          <Stat
            label="实际入场"
            value={`$${fmtPrice(result.actualEntry)}`}
          />
          <Stat
            label="滑点"
            value={`${result.slippageSigned >= 0 ? '+' : '−'}${result.slippageAbs.toFixed(2)}%`}
            tone={
              result.slippageAbs <= slippageTolerancePct
                ? 'normal'
                : result.slippageAbs <= yellowCeilingPct
                  ? 'warn'
                  : 'bad'
            }
          />
          <Stat
            label={result.action.startsWith('limit') ? '挂单股数' : '实际股数'}
            value={`${result.actualShares} 股`}
            align="right"
          />
          <Stat
            label="单股风险"
            value={`$${result.actualRiskPerShare.toFixed(4)}`}
          />
          <Stat
            label="实际风险"
            value={`${result.actualRiskMultiple.toFixed(2)}R`}
            tone={
              result.actualRiskMultiple <= 1
                ? 'normal'
                : result.actualRiskMultiple <= maxRiskMultiple
                  ? 'warn'
                  : 'bad'
            }
          />
          <Stat
            label="风险金额"
            value={`${fmtUsd(result.actualRiskUsd)}`}
            sub={fmtHkd(result.actualRiskHkd)}
            align="right"
          />
        </div>
      )}

      {/* 红色原因 */}
      {result.reasons.length > 0 && (
        <ul className="px-5 py-3 space-y-1 border-t border-white/[0.06]">
          {result.reasons.map((r, i) => (
            <li key={i} className="text-xs text-bad flex gap-2 items-start">
              <span className="text-bad/70 mt-0.5">•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      )}

      {/* 黄色 / 仓位上限警告 */}
      {result.warnings.length > 0 && (
        <ul className="px-5 py-3 space-y-1 border-t border-white/[0.06]">
          {result.warnings.map((w, i) => (
            <li key={i} className="text-xs text-warn flex gap-2 items-start">
              <span className="text-warn/70 mt-0.5">•</span>
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  sub,
  align = 'left',
  tone = 'normal'
}: {
  label: string;
  value: string;
  sub?: string;
  align?: 'left' | 'right';
  tone?: 'normal' | 'warn' | 'bad';
}) {
  const valueColor =
    tone === 'bad' ? 'text-bad' : tone === 'warn' ? 'text-warn' : 'text-white';
  return (
    <div className={align === 'right' ? 'text-right' : ''}>
      <div className="text-white/45">{label}</div>
      <div
        className={`num font-medium transition-colors duration-200 ${valueColor}`}
      >
        {value}
      </div>
      {sub && <div className="text-white/40 num text-[10px]">{sub}</div>}
    </div>
  );
}

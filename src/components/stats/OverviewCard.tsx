// 总览卡：累计盈亏（USD + HKD）+ 胜率 + 单笔期望值
import { useMemo } from 'react';
import { useSettings } from '../../hooks/useSettings';
import { useTrades } from '../../hooks/useTrades';
import { computeOverview } from '../../lib/stats';
import { fmtHkd, fmtSignedUsd } from '../../lib/format';

export default function OverviewCard() {
  const { trades } = useTrades();
  const [settings] = useSettings();
  const stats = useMemo(
    () => computeOverview(trades, settings.hkdRate),
    [trades, settings.hkdRate]
  );

  const pnlColor =
    stats.totalPnlUsd > 0
      ? 'text-ok'
      : stats.totalPnlUsd < 0
        ? 'text-bad'
        : 'text-white/65';

  const winRateText =
    stats.winRate != null
      ? `${Math.round(stats.winRate * 100)}%`
      : '—';
  const winRateSub = `${stats.wins} 赢 / ${stats.losses} 输`;

  const expText =
    stats.expectancyUsd != null ? fmtSignedUsd(stats.expectancyUsd) : '—';
  const expTone =
    stats.expectancyUsd == null
      ? 'normal'
      : stats.expectancyUsd > 0
        ? 'ok'
        : stats.expectancyUsd < 0
          ? 'bad'
          : 'normal';
  const expSub =
    stats.expectancyUsd == null
      ? '需要至少 1 输 1 赢'
      : stats.expectancyUsd > 0
        ? '正期望'
        : stats.expectancyUsd < 0
          ? '负期望'
          : '中性';

  return (
    <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4">
      <h3 className="text-[10px] uppercase tracking-wider text-white/55 mb-3">
        总览
      </h3>
      <div>
        <div className="text-[10px] text-white/45 uppercase tracking-wider">
          累计盈亏
        </div>
        <div className={`text-3xl font-bold num leading-tight ${pnlColor}`}>
          {fmtSignedUsd(stats.totalPnlUsd)}
        </div>
        <div className="text-xs text-white/45 num">
          {fmtHkd(stats.totalPnlHkd)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-white/[0.06]">
        <Stat label="胜率" value={winRateText} sub={winRateSub} />
        <Stat label="单笔期望" value={expText} sub={expSub} tone={expTone} />
      </div>
      <div className="text-[10px] text-white/40 mt-3 num">
        {stats.totalTrades} 笔 · {stats.closedTrades} 已结束
        {stats.breakEven > 0 ? ` · ${stats.breakEven} 平` : ''}
        {stats.abandoned > 0 ? ` · ${stats.abandoned} 弃` : ''}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  tone = 'normal'
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'normal' | 'ok' | 'bad';
}) {
  const valueColor =
    tone === 'ok' ? 'text-ok' : tone === 'bad' ? 'text-bad' : 'text-white';
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-white/45">
        {label}
      </div>
      <div className={`num font-semibold text-lg ${valueColor}`}>{value}</div>
      {sub && <div className="text-[10px] text-white/40 mt-0.5">{sub}</div>}
    </div>
  );
}

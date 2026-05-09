// 详细指标卡：分布（avg/best/worst/PF）+ 连胜连亏
import { useMemo } from 'react';
import { useSettings } from '../../hooks/useSettings';
import { useTrades } from '../../hooks/useTrades';
import { computeOverview } from '../../lib/stats';
import { fmtSignedUsd } from '../../lib/format';

export default function DetailMetricsCard() {
  const { trades } = useTrades();
  const [settings] = useSettings();
  const s = useMemo(
    () => computeOverview(trades, settings.hkdRate),
    [trades, settings.hkdRate]
  );

  const streakValue =
    s.currentStreak === 0
      ? '—'
      : s.currentStreak > 0
        ? `+${s.currentStreak}`
        : `${s.currentStreak}`;
  const streakSub =
    s.currentStreak === 0
      ? '尚无连胜/亏'
      : s.currentStreak > 0
        ? '连胜中'
        : '连亏中';
  const streakTone =
    s.currentStreak > 0 ? 'ok' : s.currentStreak < 0 ? 'bad' : 'normal';

  const pfText = s.profitFactor != null ? s.profitFactor.toFixed(2) : '—';
  const pfSub =
    s.profitFactor == null
      ? '尚无亏损样本'
      : s.profitFactor > 1
        ? '> 1 盈利策略'
        : s.profitFactor === 1
          ? '盈亏相抵'
          : '< 1 亏损策略';
  const pfTone =
    s.profitFactor == null
      ? 'normal'
      : s.profitFactor > 1
        ? 'ok'
        : s.profitFactor < 1
          ? 'bad'
          : 'normal';

  return (
    <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4 space-y-3">
      <h3 className="text-[10px] uppercase tracking-wider text-white/55">
        分布
      </h3>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <Stat
          label="平均赢"
          value={fmtSignedUsd(s.avgWin)}
          tone={s.avgWin > 0 ? 'ok' : 'normal'}
        />
        <Stat
          label="平均输"
          value={fmtSignedUsd(s.avgLoss)}
          tone={s.avgLoss < 0 ? 'bad' : 'normal'}
        />
        <Stat
          label="最佳"
          value={fmtSignedUsd(s.bestTrade)}
          tone={s.bestTrade > 0 ? 'ok' : 'normal'}
        />
        <Stat
          label="最差"
          value={fmtSignedUsd(s.worstTrade)}
          tone={s.worstTrade < 0 ? 'bad' : 'normal'}
        />
      </div>
      <div className="border-t border-white/[0.06] pt-2">
        <Stat label="利润因子" value={pfText} sub={pfSub} tone={pfTone} />
      </div>

      <div className="pt-3 border-t border-white/[0.06]">
        <h3 className="text-[10px] uppercase tracking-wider text-white/55 mb-2">
          连胜连亏
        </h3>
        <div className="grid grid-cols-3 gap-3 text-sm">
          <Stat
            label="当前"
            value={streakValue}
            sub={streakSub}
            tone={streakTone}
          />
          <Stat
            label="最长连胜"
            value={s.maxWinStreak.toString()}
            tone={s.maxWinStreak > 0 ? 'ok' : 'normal'}
          />
          <Stat
            label="最长连亏"
            value={s.maxLossStreak.toString()}
            tone={s.maxLossStreak > 0 ? 'bad' : 'normal'}
          />
        </div>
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
      <div className={`num font-semibold text-base ${valueColor}`}>{value}</div>
      {sub && <div className="text-[10px] text-white/40 mt-0.5">{sub}</div>}
    </div>
  );
}

// 按标的统计：按累计盈亏降序
import { useMemo } from 'react';
import { useTrades } from '../../hooks/useTrades';
import { computePerSymbol } from '../../lib/stats';
import { fmtSignedUsd } from '../../lib/format';

export default function BySymbolTable() {
  const { trades } = useTrades();
  const data = useMemo(() => computePerSymbol(trades), [trades]);

  if (data.length === 0) {
    return (
      <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4">
        <h3 className="text-[10px] uppercase tracking-wider text-white/55 mb-1">
          按标的
        </h3>
        <p className="text-white/40 text-sm py-4 text-center">
          尚无已结束的交易
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl p-4">
      <h3 className="text-[10px] uppercase tracking-wider text-white/55 mb-3">
        按标的
      </h3>
      <ul className="space-y-2">
        {data.map((s) => (
          <li
            key={s.symbol}
            className="grid grid-cols-[60px_minmax(0,1fr)_56px_84px] items-center gap-2 text-sm"
          >
            <span className="font-semibold tracking-tight">{s.symbol}</span>
            <span className="text-xs text-white/45 num">
              {s.count} 笔
              {s.wins + s.losses > 0
                ? ` · ${s.wins}赢 ${s.losses}输`
                : ''}
            </span>
            <span className="text-xs text-white/65 num text-right">
              {s.winRate != null ? `${Math.round(s.winRate * 100)}%` : '—'}
            </span>
            <span
              className={`num font-semibold text-right ${
                s.pnl > 0
                  ? 'text-ok'
                  : s.pnl < 0
                    ? 'text-bad'
                    : 'text-white/55'
              }`}
            >
              {fmtSignedUsd(s.pnl)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

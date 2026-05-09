// 日记列表：顶部累计/胜率/笔数 summary + 按日期分组的交易行
import { useMemo, useState } from 'react';
import { useTrades } from '../../hooks/useTrades';
import { classifyOutcome } from '../../types/trade';
import { fmtSignedUsd } from '../../lib/format';
import TradeRow from './TradeRow';
import TradeEditorModal from './TradeEditorModal';

const ZH_DOW = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function formatDateHeader(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = ZH_DOW[dt.getDay()];
  return `${m} 月 ${d} 日 · ${dow}`;
}

export default function JournalList() {
  const { trades } = useTrades();
  const [editingId, setEditingId] = useState<string | null>(null);

  const editingTrade = trades.find((t) => t.id === editingId) ?? null;

  // 排序：先按日期降序，同日按 createdAt 降序
  const sorted = useMemo(
    () =>
      [...trades].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [trades]
  );

  // 按 date 分组
  const grouped = useMemo(() => {
    const map = new Map<string, typeof trades>();
    for (const t of sorted) {
      if (!map.has(t.date)) map.set(t.date, []);
      map.get(t.date)!.push(t);
    }
    return Array.from(map.entries());
  }, [sorted]);

  const summary = useMemo(() => {
    let wins = 0;
    let losses = 0;
    let breakEven = 0;
    let abandoned = 0;
    let totalPnl = 0;
    for (const t of trades) {
      const o = classifyOutcome(t);
      if (o == null) continue;
      // 累计盈亏：win/loss/break_even 的 pnl 都计；abandoned 的 pnl=0 也计入（无影响）
      totalPnl += t.pnl ?? 0;
      if (o === 'win') wins++;
      else if (o === 'loss') losses++;
      else if (o === 'break_even') breakEven++;
      else if (o === 'abandoned') abandoned++;
    }
    const closed = wins + losses + breakEven + abandoned;
    return { total: trades.length, closed, wins, losses, breakEven, abandoned, totalPnl };
  }, [trades]);

  if (trades.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-white/55 text-base mb-2">还没有交易记录</div>
        <p className="text-xs text-white/35 max-w-xs mx-auto leading-relaxed">
          在「计算器」页输入有效的 ORB 计划后，点击底部
          <br />
          <span className="text-accent">「保存到日记」</span>
          按钮开始记录
        </p>
      </div>
    );
  }

  // 未完成数（exitReason 为空）
  const pendingCount = useMemo(
    () =>
      trades.filter((t) => !t.exitReason || t.exitReason === 'none').length,
    [trades]
  );

  // 胜率分母只算 win + loss
  const winRateBase = summary.wins + summary.losses;
  const winRate =
    winRateBase > 0
      ? `${Math.round((summary.wins / winRateBase) * 100)}%`
      : '—';

  // 副标行：永远显示 X 赢 / Y 输；平/弃 > 0 时附加 "X 平 Y 弃 不计"
  const winRateSub = (() => {
    if (winRateBase === 0 && summary.closed === 0) return '尚无已结束';
    const main = `${summary.wins} 赢 / ${summary.losses} 输`;
    const skipParts: string[] = [];
    if (summary.breakEven > 0) skipParts.push(`${summary.breakEven} 平`);
    if (summary.abandoned > 0) skipParts.push(`${summary.abandoned} 弃`);
    if (skipParts.length === 0) return main;
    return `${main} · ${skipParts.join(' ')}不计`;
  })();

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl px-4 py-3 grid grid-cols-3 gap-3">
        <Stat
          label="累计盈亏"
          value={fmtSignedUsd(summary.totalPnl)}
          tone={
            summary.totalPnl > 0
              ? 'ok'
              : summary.totalPnl < 0
                ? 'bad'
                : 'normal'
          }
        />
        <Stat label="胜率" value={winRate} sub={winRateSub} />
        <Stat
          label="笔数"
          value={`${summary.total}`}
          sub={`${summary.closed} 已结束`}
          align="right"
        />
      </div>

      {pendingCount > 0 && (
        <div className="bg-accent/[0.10] border border-accent/30 rounded-xl px-3 py-2.5 flex items-center gap-2.5">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 text-accent flex-none"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
          <p className="text-xs text-accent leading-snug flex-1">
            <strong className="font-semibold">{pendingCount} 笔未完成</strong>
            ，点击下方蓝色 [填写实际] 按钮补录成交价
          </p>
        </div>
      )}

      {/* 分组列表 */}
      {grouped.map(([date, list]) => (
        <section key={date}>
          <h3 className="text-[11px] text-white/45 uppercase tracking-wider mb-1.5 px-1">
            {formatDateHeader(date)}
          </h3>
          <div className="space-y-2">
            {list.map((t) => (
              <TradeRow
                key={t.id}
                trade={t}
                onClick={() => setEditingId(t.id)}
              />
            ))}
          </div>
        </section>
      ))}

      <TradeEditorModal trade={editingTrade} onClose={() => setEditingId(null)} />
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  tone = 'normal',
  align = 'left'
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'normal' | 'ok' | 'bad';
  align?: 'left' | 'right';
}) {
  const valueColor =
    tone === 'ok' ? 'text-ok' : tone === 'bad' ? 'text-bad' : 'text-white';
  return (
    <div className={align === 'right' ? 'text-right' : ''}>
      <div className="text-[10px] uppercase tracking-wider text-white/45">
        {label}
      </div>
      <div className={`num font-semibold text-base ${valueColor}`}>{value}</div>
      {sub && (
        <div className="text-[10px] text-white/40 num mt-0.5">{sub}</div>
      )}
    </div>
  );
}

// 日记列表中的单笔交易
import { classifyOutcome, type ExitReason, type Trade } from '../../types/trade';
import { fmtPrice, fmtSignedUsd } from '../../lib/format';

const REASON_LABEL: Record<ExitReason, string> = {
  take_profit: '止盈',
  stop_loss: '止损',
  manual: '手动',
  eod: '收盘',
  abandoned: '放弃',
  none: ''
};

interface Props {
  trade: Trade;
  onClick: () => void;
}

export default function TradeRow({ trade, onClick }: Props) {
  const outcome = classifyOutcome(trade);
  const dir = trade.direction === 'long' ? '↑' : '↓';
  const dirColor = trade.direction === 'long' ? 'text-ok' : 'text-bad';
  const reasonLabel =
    trade.exitReason && trade.exitReason !== 'none'
      ? REASON_LABEL[trade.exitReason]
      : '';

  // 右侧渲染分四种：abandoned / 未结束 / break_even / 有 pnl
  let right: React.ReactNode;
  if (outcome === 'abandoned') {
    right = (
      <span className="text-[11px] text-white/55 px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/15 whitespace-nowrap">
        已放弃
      </span>
    );
  } else if (outcome == null) {
    // 视觉上是按钮（实际触发由父 button 的 onClick）
    right = (
      <span className="text-xs font-semibold text-white px-2.5 py-1 rounded-full bg-accent border border-accent/60 whitespace-nowrap flex items-center gap-1 shadow-[0_2px_8px_rgba(37,99,235,0.35)]">
        填写实际
        <svg
          viewBox="0 0 16 16"
          className="w-3 h-3"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 8h6m-2-2 2 2-2 2" />
        </svg>
      </span>
    );
  } else {
    const pnlColor =
      outcome === 'win'
        ? 'text-ok'
        : outcome === 'loss'
          ? 'text-bad'
          : 'text-white/55';
    right = (
      <span className={`num font-semibold ${pnlColor}`}>
        {fmtSignedUsd(trade.pnl ?? 0)}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2.5 active:bg-white/[0.07] transition-colors"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold tracking-tight">{trade.symbol}</span>
          <span className={`${dirColor} text-base leading-none`}>{dir}</span>
          <span className="text-white/45 text-xs num">
            {trade.plannedShares} 股
          </span>
          {reasonLabel && (
            <span
              className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded ${
                trade.exitReason === 'abandoned'
                  ? 'bg-white/10 text-white/60'
                  : 'bg-white/[0.06] text-white/55'
              }`}
            >
              {reasonLabel}
            </span>
          )}
        </div>
        {right}
      </div>
      <div className="mt-1.5 flex items-center gap-3 text-[11px] text-white/40 num">
        <span>计划 {fmtPrice(trade.plannedEntry)}</span>
        <span className="text-bad/55">SL {fmtPrice(trade.plannedStop)}</span>
        <span className="text-ok/55">TP {fmtPrice(trade.plannedTarget)}</span>
      </div>
    </button>
  );
}

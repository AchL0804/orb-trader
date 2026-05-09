// 月度回撤超阈值 → 顶部 banner（不可关闭）
interface Props {
  drawdownPct: number;
  threshold: number;
}

export default function MonthlyDrawdownBanner({ drawdownPct, threshold }: Props) {
  if (drawdownPct < threshold) return null;
  return (
    <div className="bg-warn/15 border-b border-warn/35 px-4 py-2 flex items-center gap-2 text-xs text-warn">
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 flex-none" fill="currentColor">
        <path d="M8 1.5l7 12.5H1L8 1.5z" />
      </svg>
      <span className="leading-snug">
        本月回撤 <strong className="font-semibold">{drawdownPct.toFixed(1)}%</strong>{' '}
        已超 {threshold}% 阈值，建议降低仓位或暂停策略复盘
      </span>
    </div>
  );
}

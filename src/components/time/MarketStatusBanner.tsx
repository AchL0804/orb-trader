// 今日交易状态条 —— 放在 SessionCountdown 上方
// 整条可点击 → 弹出 MarketCalendarModal 展示完整日历
// 4 种状态：normal（低调绿）/ early_close（黄）/ closed（灰）/ 未知年份（黄警告）
import { useState } from 'react';
import { formatInTimeZone } from 'date-fns-tz';
import { useClock } from '../../hooks/useClock';
import {
  dayLabel,
  isMarketOpen,
  nextTradingDayLabel,
  type MarketState
} from '../../lib/marketCalendar';
import { HK } from '../../lib/time';
import MarketCalendarModal from './MarketCalendarModal';

export default function MarketStatusBanner() {
  const now = useClock(60_000);
  const state = isMarketOpen(now);
  const [calOpen, setCalOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setCalOpen(true)}
        aria-label="查看交易日历"
        className="w-full text-left active:opacity-85"
      >
        <BannerInner state={state} />
      </button>
      <MarketCalendarModal open={calOpen} onClose={() => setCalOpen(false)} />
    </>
  );
}

function BannerInner({ state }: { state: MarketState }) {
  const { today, nextTradingDay, nextClose } = state;

  // 1) 未知年份 + 工作日：警告
  if (today.type === 'normal' && !today.calendarKnown) {
    return (
      <Frame tone="warn" icon={<TriangleIcon />}>
        <div className="leading-snug">
          <div className="font-medium">
            {today.date.slice(0, 4)} 年日历未配置
          </div>
          <div className="text-[11px] text-white/55 mt-0.5">
            点击查看 · 请手动核实今日是否休市/半日
          </div>
        </div>
      </Frame>
    );
  }

  // 2) 正常交易日 —— 低调一行
  if (today.type === 'normal') {
    return (
      <Frame tone="ok" compact icon={<CheckIcon />}>
        <span className="text-white/80">
          今日正常交易 · {dayLabel(today.date)}
        </span>
      </Frame>
    );
  }

  // 3) 半日
  if (today.type === 'early_close' && nextClose) {
    const hkClose = formatInTimeZone(nextClose, HK, 'HH:mm');
    const tzLabel = formatInTimeZone(nextClose, 'America/New_York', 'zzz');
    return (
      <Frame tone="warn" icon={<TriangleIcon />}>
        <div className="leading-snug">
          <div className="font-medium">
            今日 {today.earlyCloseTime} ET 提早收盘 · {today.reason}
          </div>
          <div className="text-[11px] text-white/55 mt-0.5">
            HK 时间约 {hkClose} 收盘（{tzLabel}）
          </div>
        </div>
      </Frame>
    );
  }

  // 4) 休市
  return (
    <Frame tone="muted" icon={<CrossIcon />}>
      <div className="leading-snug">
        <div className="font-medium">今日休市 · {today.reason}</div>
        <div className="text-[11px] text-white/55 mt-0.5">
          下一交易日 {nextTradingDayLabel(nextTradingDay)}
        </div>
      </div>
    </Frame>
  );
}

type Tone = 'ok' | 'warn' | 'muted';

function Frame({
  tone,
  icon,
  children,
  compact
}: {
  tone: Tone;
  icon: React.ReactNode;
  children: React.ReactNode;
  compact?: boolean;
}) {
  const map: Record<Tone, string> = {
    ok: 'bg-ok/[0.06] border-ok/25 text-ok',
    warn: 'bg-warn/[0.08] border-warn/30 text-warn',
    muted: 'bg-white/[0.03] border-white/10 text-white/55'
  };
  return (
    <div
      className={`rounded-2xl border ${map[tone]} px-3 ${
        compact ? 'py-1.5' : 'py-2'
      } flex items-center gap-2 text-sm transition-colors`}
    >
      <span className="flex-none">{icon}</span>
      <div className="text-white/80 flex-1 min-w-0">{children}</div>
      <ChevronIcon className="text-white/30 flex-none" />
    </div>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 8.5l3 3 7-7" />
    </svg>
  );
}
function TriangleIcon() {
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5" fill="currentColor">
      <path d="M8 1.5l7 12.5H1L8 1.5z" />
    </svg>
  );
}
function CrossIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
    >
      <path d="M3 3l10 10M13 3L3 13" />
    </svg>
  );
}
function ChevronIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`w-3.5 h-3.5 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 4l4 4-4 4" />
    </svg>
  );
}

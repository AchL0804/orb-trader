// 关键时刻倒计时
// 正常日：4 行（开盘 / 入场截止 / 半日平仓 / 收盘）
// 半日：4 行，但收盘按 13:00 ET
// 休市日：单行"距离下个交易日开盘 X 天 X 小时"
import { useClock } from '../../hooks/useClock';
import {
  buildSessionEvents,
  countdownTone,
  formatCountdown,
  formatLongCountdown
} from '../../lib/time';
import {
  isMarketOpen,
  nextTradingDayLabel
} from '../../lib/marketCalendar';

const TONE: Record<string, string> = {
  green: 'text-ok',
  yellow: 'text-warn',
  red: 'text-bad animate-pulseFast',
  gray: 'text-white/30'
};

export default function SessionCountdown() {
  const now = useClock();
  const market = isMarketOpen(now);

  // 休市日：单行
  if (market.today.type === 'closed') {
    const ms = market.nextOpen.getTime() - now.getTime();
    return (
      <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl px-3 py-2.5">
        <h3 className="text-[10px] uppercase tracking-wider text-white/45 mb-1.5">
          下一交易日
        </h3>
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-white/75">
            开盘 · {nextTradingDayLabel(market.nextTradingDay)}
          </span>
          <span className="num font-semibold text-white/85">
            {formatLongCountdown(ms)}
          </span>
        </div>
      </div>
    );
  }

  // 正常 / 半日：根据 today 决定收盘时间
  const closeHour =
    market.today.type === 'early_close' && market.today.earlyCloseTime
      ? Number(market.today.earlyCloseTime.split(':')[0])
      : 16;
  const closeMin =
    market.today.type === 'early_close' && market.today.earlyCloseTime
      ? Number(market.today.earlyCloseTime.split(':')[1])
      : 0;
  const events = buildSessionEvents(now, { closeHour, closeMin });

  return (
    <div className="bg-white/[0.04] border border-white/[0.08] rounded-2xl px-3 py-2.5">
      <h3 className="text-[10px] uppercase tracking-wider text-white/45 mb-1.5">
        关键时刻
      </h3>
      <ul className="space-y-1">
        {events.map((e) => {
          const tone = countdownTone(e.msUntilToday);
          const label =
            e.key === 'close' && market.today.type === 'early_close'
              ? '美股收盘 · 半日'
              : e.label;
          return (
            <li
              key={e.key}
              className="flex items-baseline justify-between text-sm"
            >
              <span className="text-white/75">{label}</span>
              <span className={`num font-semibold tabular-nums ${TONE[tone]}`}>
                {formatCountdown(e.msUntilToday)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

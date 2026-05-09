// 美股交易日历弹窗：列出已配置年份的全部休市/半日 + 标注今日
import Modal from '../ui/Modal';
import { useClock } from '../../hooks/useClock';
import {
  configuredYears,
  dayLabel,
  etDateOf,
  getAllCalendars,
  shortMmDd,
  type MarketDay
} from '../../lib/marketCalendar';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function MarketCalendarModal({ open, onClose }: Props) {
  const now = useClock(60_000);
  const today = etDateOf(now);
  const cals = getAllCalendars();
  const years = configuredYears();
  const lastYear = years.length ? years[years.length - 1] : new Date().getFullYear();

  return (
    <Modal open={open} onClose={onClose} title="美股交易日历">
      <div className="space-y-5">
        {cals.map((c) => (
          <YearSection
            key={c.year}
            year={c.year}
            days={c.days}
            today={today}
          />
        ))}

        <section>
          <h3 className="text-xs font-semibold text-white/55 uppercase tracking-wider mb-2">
            {lastYear + 1} 及以后
          </h3>
          <div className="rounded-xl bg-warn/[0.06] border border-warn/25 px-3 py-2.5 text-xs text-white/65 leading-snug">
            日历未配置。该年份的工作日 banner 会显示"日历未配置"警告，请节假日临近时手动核实。
          </div>
        </section>

        <p className="text-[11px] text-white/40 pt-3 border-t border-white/10 leading-relaxed">
          周六 / 周日永远休市，未在此列出。
          <br />
          所有日期为 US Eastern 当地日历日。半日的"13:00 ET"对应 HK 凌晨 02:00（冬令时）/ 01:00（夏令时）。
        </p>
      </div>
    </Modal>
  );
}

function YearSection({
  year,
  days,
  today
}: {
  year: number;
  days: MarketDay[];
  today: string;
}) {
  return (
    <section>
      <h3 className="text-xs font-semibold text-white/55 uppercase tracking-wider mb-2">
        {year} 年
      </h3>
      <ul className="space-y-1">
        {days.map((d) => (
          <DayRow key={d.date} day={d} isToday={d.date === today} />
        ))}
      </ul>
    </section>
  );
}

function DayRow({ day, isToday }: { day: MarketDay; isToday: boolean }) {
  const closed = day.type === 'closed';
  const tone = closed
    ? 'bg-white/[0.03] border-white/[0.06]'
    : 'bg-warn/[0.06] border-warn/25';
  const badgeClass = closed
    ? 'bg-white/10 text-white/65'
    : 'bg-warn/20 text-warn';
  const badgeLabel = closed
    ? '休市'
    : `半日 ${day.earlyCloseTime ?? ''}`.trim();

  return (
    <li
      className={`relative rounded-xl border ${tone} px-2.5 py-2 flex items-center gap-2 text-sm ${
        isToday ? 'ring-2 ring-accent/70' : ''
      }`}
    >
      <span className="num font-medium w-12 text-white/80 flex-none">
        {shortMmDd(day.date)}
      </span>
      <span className="text-white/45 text-xs w-8 flex-none">
        {dayLabel(day.date)}
      </span>
      <span
        className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded flex-none ${badgeClass}`}
      >
        {badgeLabel}
      </span>
      <span className="flex-1 text-right text-white/65 text-xs truncate">
        {day.reason ?? ''}
      </span>
      {isToday && (
        <span className="absolute -top-1.5 -right-1.5 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-accent text-white">
          今日
        </span>
      )}
    </li>
  );
}

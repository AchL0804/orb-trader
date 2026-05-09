// 美股交易日历 —— 硬编码 2026 / 2027，离线可用
// 所有日期为 US Eastern 当地日历日（YYYY-MM-DD）
// 不联网获取；2028+ 没数据时返回 calendarKnown=false 让 UI 提示用户手动核实
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { ET } from './time';

export type MarketDayType = 'closed' | 'early_close' | 'normal';

export interface MarketDay {
  date: string; // YYYY-MM-DD (US Eastern)
  type: MarketDayType;
  reason?: string;
  /** 半日提前收盘时间，"HH:mm" ET 挂钟（仅 early_close 有） */
  earlyCloseTime?: string;
  /** 该年份是否在硬编码日历中（false = 该年的休市/半日数据未知） */
  calendarKnown: boolean;
}

// —— 数据：2026 ——
const HOLIDAYS_2026: Omit<MarketDay, 'calendarKnown'>[] = [
  { date: '2026-01-01', type: 'closed', reason: '元旦 New Year' },
  { date: '2026-01-19', type: 'closed', reason: 'MLK Day' },
  { date: '2026-02-16', type: 'closed', reason: 'Presidents Day' },
  { date: '2026-04-03', type: 'closed', reason: 'Good Friday 耶稣受难日' },
  { date: '2026-05-25', type: 'closed', reason: 'Memorial Day 阵亡将士纪念日' },
  { date: '2026-06-19', type: 'closed', reason: 'Juneteenth' },
  { date: '2026-07-03', type: 'closed', reason: '独立日观察 (Jul 4 周六)' },
  { date: '2026-09-07', type: 'closed', reason: 'Labor Day 劳动节' },
  { date: '2026-11-26', type: 'closed', reason: 'Thanksgiving 感恩节' },
  { date: '2026-12-25', type: 'closed', reason: 'Christmas 圣诞节' },
  { date: '2026-11-27', type: 'early_close', reason: '黑色星期五', earlyCloseTime: '13:00' },
  { date: '2026-12-24', type: 'early_close', reason: '平安夜', earlyCloseTime: '13:00' }
];

// —— 数据：2027 ——
const HOLIDAYS_2027: Omit<MarketDay, 'calendarKnown'>[] = [
  { date: '2027-01-01', type: 'closed', reason: '元旦' },
  { date: '2027-01-18', type: 'closed', reason: 'MLK Day' },
  { date: '2027-02-15', type: 'closed', reason: 'Presidents Day' },
  { date: '2027-03-26', type: 'closed', reason: 'Good Friday' },
  { date: '2027-05-31', type: 'closed', reason: 'Memorial Day' },
  { date: '2027-06-18', type: 'closed', reason: 'Juneteenth observed (Jun 19 周六)' },
  { date: '2027-07-05', type: 'closed', reason: '独立日观察 (Jul 4 周日)' },
  { date: '2027-09-06', type: 'closed', reason: 'Labor Day' },
  { date: '2027-11-25', type: 'closed', reason: 'Thanksgiving' },
  { date: '2027-12-26', type: 'closed', reason: 'Christmas observed (Dec 25 周六)' },
  { date: '2027-11-26', type: 'early_close', reason: '黑色星期五', earlyCloseTime: '13:00' },
  { date: '2027-12-24', type: 'early_close', reason: '平安夜', earlyCloseTime: '13:00' }
];

const CALENDARS: Record<number, Omit<MarketDay, 'calendarKnown'>[]> = {
  2026: HOLIDAYS_2026,
  2027: HOLIDAYS_2027
};

export function hasCalendarFor(year: number): boolean {
  return year in CALENDARS;
}

// —— 辅助 ——
export function etDateOf(date: Date): string {
  return formatInTimeZone(date, ET, 'yyyy-MM-dd');
}

/** 1 = Mon ... 7 = Sun（ISO 8601） */
function etDow(etDate: string): number {
  const [y, m, d] = etDate.split('-').map(Number);
  const noonUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return Number(formatInTimeZone(noonUtc, ET, 'i'));
}

function lookupHoliday(etDate: string): Omit<MarketDay, 'calendarKnown'> | undefined {
  const year = parseInt(etDate.slice(0, 4), 10);
  return CALENDARS[year]?.find((d) => d.date === etDate);
}

function addEtDays(etDate: string, days: number): string {
  const [y, m, d] = etDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

// —— 公开 API ——
export function getDayStatus(date: Date): MarketDay {
  const etDate = etDateOf(date);
  const year = parseInt(etDate.slice(0, 4), 10);
  const calendarKnown = hasCalendarFor(year);
  const dow = etDow(etDate);

  // 周末永远 closed（不依赖日历数据）
  if (dow === 6 || dow === 7) {
    return { date: etDate, type: 'closed', reason: '周末', calendarKnown };
  }

  // 已知年份 → 查节假日
  if (calendarKnown) {
    const holiday = lookupHoliday(etDate);
    if (holiday) return { ...holiday, calendarKnown };
  }

  // 默认正常交易日（未知年份会带 calendarKnown=false 让 UI 警告）
  return { date: etDate, type: 'normal', calendarKnown };
}

export function getDayStatusByEtDate(etDate: string): MarketDay {
  // Build a Date in ET noon for the given etDate
  const [y, m, d] = etDate.split('-').map(Number);
  const noonUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return getDayStatus(noonUtc);
}

export function getNextTradingDay(after: Date): MarketDay {
  let cursor = etDateOf(after);
  for (let i = 0; i < 14; i++) {
    cursor = addEtDays(cursor, 1);
    const st = getDayStatusByEtDate(cursor);
    if (st.type !== 'closed') return st;
  }
  return getDayStatusByEtDate(cursor);
}

export function getEarlyCloseTime(date: Date): Date | null {
  const st = getDayStatus(date);
  if (st.type !== 'early_close' || !st.earlyCloseTime) return null;
  return fromZonedTime(`${st.date} ${st.earlyCloseTime}:00`, ET);
}

export interface MarketState {
  status: 'open' | 'pre_market' | 'after_hours' | 'closed';
  today: MarketDay;
  nextOpen: Date;
  nextClose: Date | null;
  /** 下一交易日（休市/盘后时和 today 不同；正常时 = today） */
  nextTradingDay: MarketDay;
}

export function isMarketOpen(now: Date): MarketState {
  const today = getDayStatus(now);

  if (today.type === 'closed') {
    const next = getNextTradingDay(now);
    const nextOpen = fromZonedTime(`${next.date} 09:30:00`, ET);
    return {
      status: 'closed',
      today,
      nextOpen,
      nextClose: null,
      nextTradingDay: next
    };
  }

  // normal / early_close
  const todayOpen = fromZonedTime(`${today.date} 09:30:00`, ET);
  const closeStr =
    today.type === 'early_close' && today.earlyCloseTime
      ? today.earlyCloseTime
      : '16:00';
  const todayClose = fromZonedTime(`${today.date} ${closeStr}:00`, ET);

  if (now.getTime() < todayOpen.getTime()) {
    return {
      status: 'pre_market',
      today,
      nextOpen: todayOpen,
      nextClose: todayClose,
      nextTradingDay: today
    };
  }
  if (now.getTime() < todayClose.getTime()) {
    return {
      status: 'open',
      today,
      nextOpen: todayOpen,
      nextClose: todayClose,
      nextTradingDay: today
    };
  }

  // after hours
  const next = getNextTradingDay(now);
  const nextOpen = fromZonedTime(`${next.date} 09:30:00`, ET);
  return {
    status: 'after_hours',
    today,
    nextOpen,
    nextClose: null,
    nextTradingDay: next
  };
}

// —— 显示用辅助 ——
const ZH_DOW = ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export function dayLabel(etDate: string): string {
  return ZH_DOW[etDow(etDate)] ?? '';
}

export function shortMmDd(etDate: string): string {
  const [, m, d] = etDate.split('-');
  return `${parseInt(m, 10)}/${parseInt(d, 10)}`;
}

export function nextTradingDayLabel(md: MarketDay): string {
  const tail = md.type === 'early_close' ? '（半日）' : '';
  return `${dayLabel(md.date)} ${shortMmDd(md.date)}${tail}`;
}

// —— 全量日历（供"查看日历"弹窗用） ——
export interface YearCalendar {
  year: number;
  days: MarketDay[]; // 已按 date 升序
}

export function getAllCalendars(): YearCalendar[] {
  return Object.entries(CALENDARS)
    .map(([y, days]) => ({
      year: Number(y),
      days: [...days]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((d) => ({ ...d, calendarKnown: true }))
    }))
    .sort((a, b) => a.year - b.year);
}

export function configuredYears(): number[] {
  return Object.keys(CALENDARS).map(Number).sort((a, b) => a - b);
}

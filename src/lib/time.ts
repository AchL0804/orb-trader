// 时间助手：美东 / 香港 双时区，关键时刻倒计时
// DST 自动检测交给 IANA 时区数据库（date-fns-tz），不手动算
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

export const ET = 'America/New_York';
export const HK = 'Asia/Hong_Kong';

export type SessionKey = 'open' | 'orbCutoff' | 'halfDay' | 'close';

interface SessionDef {
  key: SessionKey;
  label: string;
  etHour: number;
  etMin: number;
}

const SESSIONS: readonly SessionDef[] = [
  { key: 'open', label: '美股开盘', etHour: 9, etMin: 30 },
  { key: 'orbCutoff', label: 'ORB 入场截止', etHour: 10, etMin: 30 },
  { key: 'halfDay', label: '半日内平仓', etHour: 11, etMin: 0 },
  { key: 'close', label: '美股收盘', etHour: 16, etMin: 0 }
];

export interface BuildSessionsOptions {
  /** 用于半日：把 'close' 事件的小时换成 13（或别的） */
  closeHour?: number;
  closeMin?: number;
}

export interface SessionEvent {
  key: SessionKey;
  label: string;
  /** 今日 ET 该时刻对应的 UTC Date（用于"是否已过"判断） */
  todayOccurrence: Date;
  /** 下次发生时间（今天若未过 = 今天，已过 = 明天） */
  nextOccurrence: Date;
  /** 当前到 todayOccurrence 的毫秒数；负数 = 已过 */
  msUntilToday: number;
  /** 距离 nextOccurrence 的毫秒数（永远 > 0） */
  msUntilNext: number;
  passedToday: boolean;
}

const pad = (n: number) => n.toString().padStart(2, '0');

function buildOnDate(etDateStr: string, hour: number, minute: number): Date {
  // fromZonedTime 把 ET 挂钟时间 → UTC Date
  return fromZonedTime(`${etDateStr} ${pad(hour)}:${pad(minute)}:00`, ET);
}

export function buildSessionEvents(
  now: Date,
  options: BuildSessionsOptions = {}
): SessionEvent[] {
  const { closeHour = 16, closeMin = 0 } = options;
  const todayET = formatInTimeZone(now, ET, 'yyyy-MM-dd');
  const tomorrowET = formatInTimeZone(
    new Date(now.getTime() + 24 * 3600 * 1000),
    ET,
    'yyyy-MM-dd'
  );

  return SESSIONS.map((s) => {
    const hour = s.key === 'close' ? closeHour : s.etHour;
    const minute = s.key === 'close' ? closeMin : s.etMin;
    const todayTarget = buildOnDate(todayET, hour, minute);
    const tomorrowTarget = buildOnDate(tomorrowET, hour, minute);
    const msToday = todayTarget.getTime() - now.getTime();
    const passed = msToday < 0;
    const next = passed ? tomorrowTarget : todayTarget;
    return {
      key: s.key,
      label: s.label,
      todayOccurrence: todayTarget,
      nextOccurrence: next,
      msUntilToday: msToday,
      msUntilNext: next.getTime() - now.getTime(),
      passedToday: passed
    };
  });
}

export interface ClockParts {
  etTime: string;   // HH:mm:ss
  etTz: string;     // EDT / EST
  etDate: string;   // yyyy-MM-dd
  hkTime: string;   // HH:mm:ss
  hkDay: string;    // 周一/二...（按 zh-Hant 习惯）
}

const HK_DAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function clockParts(now: Date): ClockParts {
  const hkDow = Number(formatInTimeZone(now, HK, 'i')) % 7; // ISO: 1..7 (Mon..Sun)
  // 转成 0..6（Sun..Sat）方便取 HK_DAY_LABELS
  const hkDayIdx = hkDow === 0 ? 0 : hkDow; // 7→0 (Sun)
  return {
    etTime: formatInTimeZone(now, ET, 'HH:mm:ss'),
    etTz: formatInTimeZone(now, ET, 'zzz'),
    etDate: formatInTimeZone(now, ET, 'yyyy-MM-dd'),
    hkTime: formatInTimeZone(now, HK, 'HH:mm:ss'),
    hkDay: HK_DAY_LABELS[hkDayIdx === 7 ? 0 : hkDayIdx]
  };
}

/** 倒计时格式化：< 1h 用 m:ss；≥ 1h 用 h:mm:ss */
export function formatCountdown(ms: number): string {
  if (ms < 0) return '已过';
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${m}:${pad(s)}`;
}

/** 跨日倒计时（X 天 Y 小时 / X 小时 Y 分） */
export function formatLongCountdown(ms: number): string {
  if (ms < 0) return '已过';
  const totalMin = Math.floor(ms / 60000);
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return `${days} 天 ${hours} 小时`;
  if (hours > 0) return `${hours} 小时 ${mins} 分`;
  return `${mins} 分`;
}

export type CountdownTone = 'green' | 'yellow' | 'red' | 'gray';

export function countdownTone(ms: number): CountdownTone {
  if (ms < 0) return 'gray';
  const min = ms / 60000;
  if (min < 5) return 'red';
  if (min < 30) return 'yellow';
  return 'green';
}

/**
 * 營業時間：把店家資料裡的文字（例如「週一-週五 08:30-12:00、13:00-18:30；週六 08:30-17:00」）
 * 解析成每週時段，用來判斷「營業中／已打烊」。一律用台灣時間（Asia/Taipei）判斷，不管手機設在哪個時區。
 */

/** 分鐘區間 [開, 關)，關門 24:00 記為 1440 */
export type Range = [number, number];

export interface WeeklyHours {
  /** index 0 = 週日 … 6 = 週六；空陣列 = 公休 */
  days: Range[][];
  /** 這幾天資料不完整（例如「週六至16:00」），當天狀態算「未知」 */
  unknownDays: number[];
  is24h: boolean;
  /** 只有時間沒有星期，或原文帶有附註，僅供參考 */
  approximate: boolean;
}

const DAY_CHARS = '日一二三四五六';
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const FULL_DAY: Range = [0, 1440];

function dayRange(from: number, to: number): number[] {
  const out: number[] = [];
  for (let d = from; ; d = (d + 1) % 7) {
    out.push(d);
    if (d === to) break;
  }
  return out;
}

/** 解析「每日」「平日」「例假日」「週一-週五」「週一、三、五」「週日-週五」等星期描述 */
function parseDays(s: string): number[] | null {
  if (/每日|每天|全年無休/.test(s)) return ALL_DAYS;
  const days = new Set<number>();
  if (/平日/.test(s)) [1, 2, 3, 4, 5].forEach((d) => days.add(d));
  if (/例假日|假日/.test(s) && !/平日/.test(s.replace(/例假日|假日/g, ''))) [0, 6].forEach((d) => days.add(d));
  const re = /週([日一二三四五六])(?:\s*[-~～至到]\s*週?([日一二三四五六]))?((?:[、,，]\s*週?[日一二三四五六])*)/g;
  for (const m of s.matchAll(re)) {
    const from = DAY_CHARS.indexOf(m[1]);
    if (m[2]) dayRange(from, DAY_CHARS.indexOf(m[2])).forEach((d) => days.add(d));
    else days.add(from);
    for (const c of m[3].matchAll(/[日一二三四五六]/g)) days.add(DAY_CHARS.indexOf(c[0]));
  }
  return days.size ? [...days] : null;
}

function parseRanges(s: string): Range[] {
  if (/24\s*小時|24\s*h/i.test(s)) return [FULL_DAY];
  const out: Range[] = [];
  for (const m of s.matchAll(/(\d{1,2}):(\d{2})\s*[-~～至到]\s*(\d{1,2}):(\d{2})/g)) {
    const start = Number(m[1]) * 60 + Number(m[2]);
    const end = Number(m[3]) * 60 + Number(m[4]);
    out.push([start, end <= start ? 1440 : end]);
  }
  return out;
}

export function parseHours(raw: string | null | undefined): WeeklyHours | null {
  if (!raw) return null;
  let approximate = false;
  let text = raw.replace(/：/g, ':').replace(/[－–—]/g, '-');
  if (/[（(][^）)]*[）)]/.test(text)) {
    approximate = true;
    text = text.replace(/[（(][^）)]*[）)]/g, '');
  }

  // 整天：24 小時（含「自稱24h」「全年365天24小時」）
  if (/24\s*小時|24\s*h/i.test(text) && !/\d{1,2}:\d{2}/.test(text)) {
    return { days: ALL_DAYS.map(() => [FULL_DAY]), unknownDays: [], is24h: true, approximate };
  }

  const perDay = new Map<number, Range[]>();
  const closed = new Set<number>();
  const unknown = new Set<number>();
  let fallback: Range[] | null = null;

  for (const seg of text.split(/[；;，,]/).map((x) => x.trim()).filter(Boolean)) {
    const firstDigit = seg.search(/\d/);
    const dayPart = firstDigit >= 0 ? seg.slice(0, firstDigit) : seg;
    const days = parseDays(dayPart) ?? (/全年無休/.test(seg) ? ALL_DAYS : null);
    const ranges = parseRanges(seg);
    if (days && /休/.test(dayPart) && !ranges.length) days.forEach((d) => closed.add(d));
    else if (days && ranges.length) days.forEach((d) => perDay.set(d, [...(perDay.get(d) ?? []), ...ranges]));
    else if (days) days.forEach((d) => unknown.add(d)); // 例如「週六至16:00」
    else if (ranges.length) {
      fallback = [...(fallback ?? []), ...ranges];
      if (!/全年無休|每日/.test(seg)) approximate = true;
    }
  }

  if (!perDay.size && !fallback) return null; // 例如「營業至22:00」「請先來電」
  // 只寫了單一天（例如「週一 10:00-21:30」），多半是資料不完整，當作未知
  if (perDay.size === 1 && !fallback && !closed.size) return null;

  const days = ALL_DAYS.map((d) => {
    if (unknown.has(d)) return [];
    if (perDay.has(d)) return perDay.get(d)!.sort((a, b) => a[0] - b[0]);
    if (closed.has(d)) return [];
    return fallback ?? [];
  });
  if (unknown.size) approximate = true;
  return { days, unknownDays: [...unknown], is24h: false, approximate };
}

/* ---------- 目前狀態 ---------- */

/** paused＝Google 顯示暫時歇業，營業時間不可信 */
export type OpenState = 'open' | 'closing' | 'closed' | 'unknown' | 'paused';

export interface OpenStatus {
  state: OpenState;
  /** 例如「營業中・到 19:00」「已打烊・明天 08:30 開」 */
  label: string;
  approximate: boolean;
}

export interface TaipeiTime {
  day: number;
  minutes: number;
}

const WEEKDAY: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const taipeiFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Taipei', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function taipeiTime(now: Date): TaipeiTime {
  const parts = Object.fromEntries(taipeiFmt.formatToParts(now).map((p) => [p.type, p.value]));
  return { day: WEEKDAY[parts.weekday], minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

/** 夜間：22:00–06:00（台灣時間） */
export function isNight(now: Date): boolean {
  const { minutes } = taipeiTime(now);
  return minutes >= 22 * 60 || minutes < 6 * 60;
}

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const DAY_LABEL = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
const CLOSING_SOON_MIN = 60;

export function openStatus(h: WeeklyHours | null, now: Date): OpenStatus {
  if (!h) return { state: 'unknown', label: '營業時間未知', approximate: false };
  if (h.is24h) return { state: 'open', label: '24 小時營業', approximate: h.approximate };
  const { day, minutes } = taipeiTime(now);
  if (h.unknownDays.includes(day)) return { state: 'unknown', label: '今天營業時間未知', approximate: true };

  const current = h.days[day].find(([s, e]) => minutes >= s && minutes < e);
  if (current) {
    const left = current[1] - minutes;
    return left <= CLOSING_SOON_MIN
      ? { state: 'closing', label: `即將打烊・${hhmm(current[1])}`, approximate: h.approximate }
      : { state: 'open', label: `營業中・到 ${hhmm(current[1])}`, approximate: h.approximate };
  }

  // 找下一次開門
  for (let offset = 0; offset < 7; offset++) {
    const d = (day + offset) % 7;
    const next = h.days[d].find(([s]) => offset > 0 || s > minutes);
    if (next) {
      const when = offset === 0 ? '今天' : offset === 1 ? '明天' : DAY_LABEL[d];
      return { state: 'closed', label: `已打烊・${when} ${hhmm(next[0])} 開`, approximate: h.approximate };
    }
  }
  return { state: 'closed', label: '已打烊', approximate: h.approximate };
}

import { describe, expect, it } from 'vitest';
import shopsJson from '../../data/shops.json';
import { isNight, openStatus, parseHours } from '../hours';

/** 建立台灣時間：2026-12-07 是週一 */
const tw = (iso: string) => new Date(`${iso}+08:00`);
const MON_10 = tw('2026-12-07T10:00:00');
const MON_1230 = tw('2026-12-07T12:30:00');
const MON_1830 = tw('2026-12-07T18:30:00');
const SAT_1000 = tw('2026-12-12T10:00:00');
const SUN_1000 = tw('2026-12-13T10:00:00');
const MON_2330 = tw('2026-12-07T23:30:00');

describe('parseHours', () => {
  it('週一-週五 + 週六，中午休息', () => {
    const h = parseHours('週一-週五 08:30-12:00、13:00-18:30；週六 08:30-12:00、13:00-17:00')!;
    expect(h.days[1]).toEqual([[510, 720], [780, 1110]]);
    expect(h.days[6]).toEqual([[510, 720], [780, 1020]]);
    expect(h.days[0]).toEqual([]);
  });
  it('每日、24:00 打烊', () => {
    expect(parseHours('每日 09:00-24:00')!.days[3]).toEqual([[540, 1440]]);
  });
  it('週日休', () => {
    const h = parseHours('週一-週六 09:00-18:00；週日休')!;
    expect(h.days[0]).toEqual([]);
    expect(h.days[6]).toEqual([[540, 1080]]);
  });
  it('跨週日的範圍：週日-週五', () => {
    const h = parseHours('週日-週五 09:00-21:00；週六 08:30-21:00')!;
    expect(h.days[0]).toEqual([[540, 1260]]);
    expect(h.days[5]).toEqual([[540, 1260]]);
    expect(h.days[6]).toEqual([[510, 1260]]);
  });
  it('列舉星期：週一、三、四、五／週二、六', () => {
    const h = parseHours('週一、三、四、五 10:00-19:00；週二、六 10:00-18:00')!;
    expect(h.days[3]).toEqual([[600, 1140]]);
    expect(h.days[2]).toEqual([[600, 1080]]);
    expect(h.days[0]).toEqual([]);
  });
  it('平日／例假日', () => {
    const h = parseHours('平日 08:00-20:30；例假日 08:00-18:00')!;
    expect(h.days[2]).toEqual([[480, 1230]]);
    expect(h.days[0]).toEqual([[480, 1080]]);
  });
  it('玻璃店格式：只有時間＋週日公休', () => {
    const h = parseHours('10:00-20:00，週日公休')!;
    expect(h.days[1]).toEqual([[600, 1200]]);
    expect(h.days[0]).toEqual([]);
    expect(h.approximate).toBe(true);
  });
  it('24 小時的各種寫法', () => {
    for (const t of ['24小時', '週一-週日 24小時', '24小時全年無休', '全年365天24小時', '自稱24h', '店家自稱24h緊急補胎換胎']) {
      expect(parseHours(t)!.is24h).toBe(true);
    }
  });
  it('看不懂或不完整的回傳 null', () => {
    expect(parseHours('營業至22:00')).toBeNull();
    expect(parseHours('請先來電')).toBeNull();
    expect(parseHours('週一 10:00-21:30')).toBeNull();
    expect(parseHours(null)).toBeNull();
  });
  it('「週六至16:00」當天記為未知', () => {
    const h = parseHours('週一-週五 08:30-11:50、13:30-17:30；週六至16:00')!;
    expect(h.unknownDays).toEqual([6]);
    expect(openStatus(h, SAT_1000).state).toBe('unknown');
  });
  it('資料裡每一筆營業時間都不會讓解析器出錯', () => {
    for (const s of shopsJson as { hours: string | null }[]) expect(() => parseHours(s.hours)).not.toThrow();
  });
});

describe('openStatus（台灣時間）', () => {
  const h = parseHours('週一-週五 08:30-12:00、13:00-18:30；週六 08:30-12:00')!;
  it('營業中', () => expect(openStatus(h, MON_10)).toMatchObject({ state: 'open', label: '營業中・到 12:00' }));
  it('午休：今天稍後開', () => expect(openStatus(h, MON_1230).label).toBe('已打烊・今天 13:00 開'));
  it('即將打烊', () => expect(openStatus(h, MON_1830).state).toBe('closed'));
  it('週日公休：明天開', () => expect(openStatus(h, SUN_1000).label).toBe('已打烊・明天 08:30 開'));
  it('即將打烊（剩 60 分鐘內）', () => {
    expect(openStatus(parseHours('每日 09:00-19:00'), MON_1830)).toMatchObject({ state: 'closing', label: '即將打烊・19:00' });
  });
  it('24 小時', () => expect(openStatus(parseHours('24小時'), MON_2330).state).toBe('open'));
  it('沒有資料 → 未知', () => expect(openStatus(null, MON_10).state).toBe('unknown'));
});

describe('isNight', () => {
  it('22:00–06:00 是夜間', () => {
    expect(isNight(MON_2330)).toBe(true);
    expect(isNight(tw('2026-12-07T05:59:00'))).toBe(true);
    expect(isNight(tw('2026-12-07T06:00:00'))).toBe(false);
    expect(isNight(MON_10)).toBe(false);
  });
});

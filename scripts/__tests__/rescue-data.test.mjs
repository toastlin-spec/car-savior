import { describe, expect, it } from 'vitest';
import { extOf, insurerHotlines, insurerTips, parseTowRows, sectionsOf, towKmOf } from '../rescue-data.mjs';
import insurers from '../../src/data/insurers.json';
import tow from '../../src/data/highway-tow.json';

describe('產險公司', () => {
  it('轉接說明改成車主看得懂的「接通後按 N」', () => {
    expect(extOf('轉1')).toBe('接通後按 1');
    expect(extOf('轉2（轉1車禍現場、轉3理賠服務）')).toBe('接通後按 2（按 1 車禍現場、按 3 理賠服務）');
    expect(extOf('客服轉1再轉3為道路救援')).toBe('接通後按 1 再按 3');
    expect(extOf('')).toBeNull();
  });

  it('免費拖吊公里數', () => {
    expect(towKmOf('丙式以上車體險：不限次數、20公里')).toEqual({ min: 20, max: 20, unlimited: false });
    expect(towKmOf('甲乙式車體險拖吊100公里、丙式80公里；任意險享50公里')).toEqual({ min: 50, max: 100, unlimited: false });
    expect(towKmOf('贈100公里；5年內新車送不限公里數、5-10年車送20公里')).toEqual({ min: 20, max: 100, unlimited: true });
    expect(towKmOf('須致電客服專線查詢權益')).toBeNull();
  });

  it('救援專線：第一支為主要，帶出合作廠商名稱與備用號碼', () => {
    const fubon = insurerHotlines({ rescue_hotline: '0800-071-111；0800-013-013', rescue_vendor: '行遍天下（0800-071-111）、全鋒（0800-013-013）', notes: '' });
    expect(fubon).toEqual([
      { number: '0800-071-111', label: '行遍天下', primary: true },
      { number: '0800-013-013', label: '全鋒', primary: false },
    ]);
    const want = insurerHotlines({ rescue_hotline: '0800-024-024；0800-257-885', notes: '0800-257-885見於彙整，App可列為備用，優先撥0800-024-024。' });
    expect(want.map((h) => h.label)).toEqual([null, '備用']);
  });

  it('注意事項不放查核過程的說明', () => {
    expect(insurerTips('官網現行救援專線為0800-212-551；另見0800-886-669為舊／其他彙整版本，App以212-551為主。')).toEqual([]);
    expect(insurerTips('官網明載：須即時透過0800-078-888申告。國道緊急先由其他拖吊業者拖離者，30天內可憑三聯單申請退費。'))
      .toEqual(['須即時透過0800-078-888申告。', '國道緊急先由其他拖吊業者拖離者，30天內可憑三聯單申請退費。']);
  });

  it('資料完整：14 家、每家都有救援專線、沒有內部查核字眼', () => {
    expect(insurers).toHaveLength(14);
    for (const x of insurers) {
      expect(x.hotlines.length).toBeGreaterThan(0);
      expect(x.hotlines[0].number).toMatch(/^0\d{2,3}-\d{3}-\d{3}$/);
      expect(x.tips.join('')).not.toMatch(/Money101|Roo|彙整|App以|疑為|勿用|待確認/);
    }
  });
});

describe('國道特約拖吊', () => {
  it('區段：括號裡的年份不算區段，舊資料另外標出', () => {
    expect(sectionsOf('1、7(舊110年PDF)')).toEqual({ sections: [1, 7], outdated: [7] });
    expect(sectionsOf('未標示(僅全區表)')).toEqual({ sections: [], outdated: [] });
    expect(sectionsOf('1、2、3、4、5、6').sections).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('同一支電話、同一個地址合併；「托吊」誤植改回「拖吊」；區段表的名稱優先', () => {
    const rows = [
      { company: '乙鋒汽車托吊有限公司', county: '臺南市', address: '臺南市歸仁區大德路885之1號', phone: '06-2539999', toll_free: '0800-088895', small: 'Y', large: '', districts: '未標示(僅全區表)', source: '全區', notes: '' },
      { company: '乙鋒汽車拖吊有限公司', county: '臺南市', address: '臺南市歸仁區大德路885之1號', phone: '06-2539999', toll_free: '0800-088895', small: 'Y', large: 'Y', districts: '6', source: '6', notes: '' },
      { company: '金乙輪汽車有限公司', county: '臺中市', address: '臺中市西區柳川東路二段53巷8號', phone: '04-23714801', toll_free: '0800-437119', small: 'Y', large: 'Y', districts: '未標示(僅全區表)', source: '全區', notes: '' },
      { company: '金友輪汽車有限公司', county: '臺中市', address: '臺中市西區柳川東路二段53巷8號', phone: '04-23714801', toll_free: '0800-437119', small: 'Y', large: 'Y', districts: '4', source: '4', notes: '市話另有版本：04-0000000' },
    ];
    const [a, b] = parseTowRows(rows, '2026-12-04');
    expect(a).toMatchObject({ name: '乙鋒汽車拖吊有限公司', aka: [], county: '台南市', sections: [6], regions: ['south'], inAllTable: true, large: true, needsCheck: false });
    expect(b).toMatchObject({ name: '金友輪汽車有限公司', aka: ['金乙輪汽車有限公司'], regions: ['central'], altPhones: ['04-0000000'], needsCheck: true });
  });

  it('沒有縣市欄時從地址判斷；沒有區段時依所在縣市歸地區', () => {
    const [x] = parseTowRows([{ company: '中區拖吊有限公司', county: '', address: '苗栗市公館鄉鶴岡村9鄰273-2號', phone: '037-351739', toll_free: '0800-506886', small: 'Y', large: 'Y', districts: '未標示(僅全區表)', source: '全區', notes: '' }], 'd');
    expect(x.county).toBe('苗栗縣');
    expect(x.regions).toEqual(['central']);
  });

  it('資料完整：46 列合併為 42 家，每家都有 0800 與地區', () => {
    expect(tow).toHaveLength(42);
    for (const t of tow) {
      expect(t.tollFree).toMatch(/^0800-/);
      expect(t.regions.length).toBeGreaterThan(0);
    }
    expect(tow.filter((t) => t.regions.includes('n5')).map((t) => t.name)).toEqual(['祥揚汽車有限公司']);
  });
});

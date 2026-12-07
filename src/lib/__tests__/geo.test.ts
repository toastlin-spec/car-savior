import { describe, expect, it } from 'vitest';
import shopsJson from '../../data/shops.json';
import type { Shop } from '../../types';
import type { ShopResult } from '../geo';
import type { OpenStatus } from '../hours';
import { compareResults, countyCenters, distanceKm, isInTaiwan, searchShops } from '../geo';
import { DEFAULT_FILTERS, parseSearch, resultsPath } from '../searchParams';

const shops = shopsJson as Shop[];
const base: Shop = {
  id: 'X', name: 'X', brand: '個體戶', category: null, services: ['glass'], kind: 'shop', county: '台中市', address: 'A',
  phone: '0900-000-000', phoneNote: null, lat: null, lng: null, placeId: null, coordSource: null, businessStatus: null,
  rating: null, reviewCount: null, ratingSource: null, priceText: null, priceFrom: null, hours: null, open24h: 'no',
  serviceArea: null, onsite: false, onsiteNote: null, memberOnly: false, warnings: [], note: null, source: null, dataDate: '2026-12-03',
};
const tw = (iso: string) => new Date(`${iso}+08:00`);
const DAY = tw('2026-12-07T10:00:00'); // 週一早上
const NIGHT = tw('2026-12-07T23:30:00'); // 週一深夜
const unknown = { state: 'unknown' as const, label: '', approximate: false };
const open = { state: 'open' as const, label: '', approximate: false };
const closed = { state: 'closed' as const, label: '', approximate: false };
const r = (shop: Partial<Shop>, distanceKm: number, status: OpenStatus = unknown): ShopResult => ({ shop: { ...base, ...shop }, distanceKm, status });

describe('distanceKm', () => {
  it('台北車站到高雄車站約 297 公里', () => {
    const d = distanceKm({ lat: 25.0478, lng: 121.517 }, { lat: 22.6394, lng: 120.3025 });
    expect(d).toBeGreaterThan(290);
    expect(d).toBeLessThan(305);
  });
});

describe('searchShops（玻璃）', () => {
  const taichung = { lat: 24.1477, lng: 120.6736 };

  it('只回傳半徑內的玻璃店面', () => {
    const { results } = searchShops(shops, taichung, { service: 'glass', radiusKm: 10, filters: DEFAULT_FILTERS, now: DAY });
    expect(results.length).toBeGreaterThan(3);
    for (const x of results) {
      expect(x.distanceKm).toBeLessThanOrEqual(10);
      expect(x.shop.services).toContain('glass');
    }
  });

  it('半徑內沒有店家時自動放寬到 20 公里', () => {
    const res = searchShops([{ ...base, lat: 24.0, lng: 121.0 }], { lat: 24.12, lng: 121.0 }, { service: 'glass', radiusKm: 10, filters: DEFAULT_FILTERS, now: DAY });
    expect(res.expandedToKm).toBe(20);
    expect(res.results).toHaveLength(1);
  });

  it('篩選：可到府／有公開價／4.5 星以上', () => {
    const list = [
      { ...base, id: 'a', lat: 24, lng: 121, onsite: true },
      { ...base, id: 'b', lat: 24, lng: 121, priceFrom: 1000 },
      { ...base, id: 'c', lat: 24, lng: 121, rating: 4.6 },
    ];
    const ids = (f: Partial<typeof DEFAULT_FILTERS>) =>
      searchShops(list, { lat: 24, lng: 121 }, { service: 'glass', radiusKm: 5, filters: { ...DEFAULT_FILTERS, ...f }, now: DAY }).results.map((x) => x.shop.id);
    expect(ids({ onsite: true })).toEqual(['a']);
    expect(ids({ hasPrice: true })).toEqual(['b']);
    expect(ids({ highRating: true })).toEqual(['c']);
  });

  it('沒有座標的同縣市店家放進 unlocated', () => {
    const list = [{ ...base, id: 'a', lat: 24, lng: 121 }, { ...base, id: 'b' }, { ...base, id: 'c', county: '台北市' }];
    const res = searchShops(list, { lat: 24, lng: 121 }, { service: 'glass', radiusKm: 5, filters: DEFAULT_FILTERS, now: DAY });
    expect(res.nearestCounty).toBe('台中市');
    expect(res.unlocated.map((s) => s.id)).toEqual(['b']);
  });

  it('玻璃搜尋不會出現補胎店', () => {
    const list = [{ ...base, id: 't', services: ['tire' as const], lat: 24, lng: 121 }];
    expect(searchShops(list, { lat: 24, lng: 121 }, { service: 'glass', radiusKm: 5, filters: DEFAULT_FILTERS, now: DAY }).results).toHaveLength(0);
  });
});

describe('searchShops（補胎）', () => {
  const tire = (p: Partial<Shop>): Shop => ({ ...base, services: ['tire'], ...p });
  const here = { lat: 24, lng: 121 };
  const km = (k: number) => ({ lat: 24 + k / 111, lng: 121 });

  it('救援、原廠、專線不會混進店面列表，各自分開', () => {
    const list = [
      tire({ id: 'shop', ...km(1) }),
      tire({ id: 'rescue', kind: 'rescue', serviceArea: ['台中市'], ...km(1) }),
      tire({ id: 'oem', kind: 'oem', county: '全台', serviceArea: ['全台'] }),
      tire({ id: '1968', kind: 'hotline', county: '全台', serviceArea: ['全台'] }),
    ];
    const res = searchShops(list, here, { service: 'tire', radiusKm: 10, filters: DEFAULT_FILTERS, now: DAY });
    expect(res.results.map((x) => x.shop.id)).toEqual(['shop']);
    expect(res.rescue.map((s) => s.id)).toEqual(['rescue']);
    expect(res.oem.map((s) => s.id)).toEqual(['oem']);
    expect(res.hotline.map((s) => s.id)).toEqual(['1968']);
  });

  it('救援只列服務你所在縣市（或全台）的，在地的排前面', () => {
    const list = [
      tire({ id: 'shop', ...km(1) }),
      tire({ id: 'all', kind: 'rescue', county: '全台', serviceArea: ['全台'] }),
      tire({ id: 'tc', kind: 'rescue', serviceArea: ['台中市', '彰化縣'] }),
      tire({ id: 'ks', kind: 'rescue', county: '高雄市', serviceArea: ['高雄市'] }),
    ];
    const res = searchShops(list, here, { service: 'tire', radiusKm: 10, filters: DEFAULT_FILTERS, now: DAY });
    expect(res.rescue.map((s) => s.id)).toEqual(['tc', 'all']);
  });

  it('營業中的排在已打烊前面，即使比較遠', () => {
    const list = [
      tire({ id: 'near-closed', hours: '每日 08:00-18:00', ...km(1) }),
      tire({ id: 'far-open', hours: '24小時', open24h: 'verified', ...km(8) }),
    ];
    const res = searchShops(list, here, { service: 'tire', radiusKm: 10, filters: DEFAULT_FILTERS, now: NIGHT });
    expect(res.results.map((x) => x.shop.id)).toEqual(['far-open', 'near-closed']);
  });

  it('夜間：24 小時店面放寬到 30 公里，白天不會', () => {
    const list = [tire({ id: 'tm', hours: '24小時', open24h: 'verified', ...km(25) }), tire({ id: 'near', ...km(2) })];
    const night = searchShops(list, here, { service: 'tire', radiusKm: 10, filters: DEFAULT_FILTERS, now: NIGHT });
    expect(night.night).toBe(true);
    expect(night.results.find((x) => x.shop.id === 'tm')?.beyondRadius).toBe(true);
    const day = searchShops(list, here, { service: 'tire', radiusKm: 10, filters: DEFAULT_FILTERS, now: DAY });
    expect(day.results.map((x) => x.shop.id)).toEqual(['near']);
  });

  it('篩選：營業中／24 小時／可外出補胎', () => {
    const list = [
      tire({ id: 'open', hours: '每日 08:00-20:00', ...km(1) }),
      tire({ id: '24h', hours: '24小時', open24h: 'verified', ...km(1) }),
      tire({ id: 'out', onsite: true, ...km(1) }),
    ];
    const ids = (f: Partial<typeof DEFAULT_FILTERS>) =>
      searchShops(list, here, { service: 'tire', radiusKm: 5, filters: { ...DEFAULT_FILTERS, ...f }, now: DAY }).results.map((x) => x.shop.id).sort();
    expect(ids({ openNow: true })).toEqual(['24h', 'open']);
    expect(ids({ open24h: true })).toEqual(['24h']);
    expect(ids({ onsite: true })).toEqual(['out']);
  });

  it('Google 標示暫時歇業：不算營業中，排在營業中後面，夜間不放寬距離', () => {
    const list = [
      tire({ id: 'paused', hours: '24小時', open24h: 'verified', businessStatus: 'CLOSED_TEMPORARILY', ...km(1) }),
      tire({ id: 'open', hours: '24小時', open24h: 'verified', ...km(5) }),
      tire({ id: 'paused-far', hours: '24小時', open24h: 'verified', businessStatus: 'CLOSED_TEMPORARILY', ...km(25) }),
    ];
    const res = searchShops(list, here, { service: 'tire', radiusKm: 10, filters: DEFAULT_FILTERS, now: NIGHT });
    expect(res.results.map((x) => x.shop.id)).toEqual(['open', 'paused']);
    expect(res.results[1].status.state).toBe('paused');
    const openOnly = searchShops(list, here, { service: 'tire', radiusKm: 10, filters: { ...DEFAULT_FILTERS, openNow: true }, now: NIGHT });
    expect(openOnly.results.map((x) => x.shop.id)).toEqual(['open']);
  });

  it('Google 標示永久歇業的店不列出', () => {
    const list = [tire({ id: 'gone', businessStatus: 'CLOSED_PERMANENTLY', ...km(1) })];
    expect(searchShops(list, here, { service: 'tire', radiusKm: 10, filters: DEFAULT_FILTERS, now: DAY }).results).toHaveLength(0);
  });
});

describe('compareResults', () => {
  it('同一公里級距內評分高者在前', () => {
    expect(compareResults(r({ rating: 4.0 }, 2.1), r({ rating: 4.9 }, 2.8))).toBeGreaterThan(0);
  });
  it('評論數少的高分不會壓過評論數多的店', () => {
    expect(compareResults(r({ rating: 4.3, reviewCount: 31 }, 2.3), r({ rating: 5.0, reviewCount: 1 }, 2.9))).toBeLessThan(0);
  });
  it('不同級距時近的在前，不管評分', () => {
    expect(compareResults(r({ rating: 3.0 }, 1.2), r({ rating: 5.0 }, 2.2))).toBeLessThan(0);
  });
  it('營業中優先於未知、未知優先於已打烊', () => {
    expect(compareResults(r({}, 9, open), r({}, 1, unknown))).toBeLessThan(0);
    expect(compareResults(r({}, 9, unknown), r({}, 1, closed))).toBeLessThan(0);
  });
});

describe('資料完整性', () => {
  it('每筆都有 id、店名、縣市、服務類別，id 不重複', () => {
    expect(new Set(shops.map((s) => s.id)).size).toBe(shops.length);
    for (const s of shops) {
      expect(s.name).toBeTruthy();
      expect(s.county).toBeTruthy();
      expect(s.services.length).toBeGreaterThan(0);
    }
  });
  it('玻璃 107 筆、補胎 240 筆', () => {
    expect(shops.filter((s) => s.services.includes('glass'))).toHaveLength(107);
    expect(shops.filter((s) => s.services.includes('tire'))).toHaveLength(240);
  });
  it('座標都在台灣本島範圍內', () => {
    for (const s of shops.filter((x) => x.lat != null)) {
      expect(s.lat!).toBeGreaterThan(21.8);
      expect(s.lat!).toBeLessThan(25.4);
      expect(s.lng!).toBeGreaterThan(119.9);
      expect(s.lng!).toBeLessThan(122.1);
    }
  });
  it('救援／原廠／專線都有服務範圍', () => {
    for (const s of shops.filter((x) => x.kind !== 'shop')) expect(s.serviceArea?.length).toBeGreaterThan(0);
  });
  it('App 上不會出現含「指控」字眼的備註', () => {
    for (const s of shops) expect(`${s.note ?? ''}${s.warnings.join('')}`).not.toMatch(/指控/);
  });
  it('每個有店家的縣市都有搜尋中心，且台北市不會偏到內湖', () => {
    const centers = countyCenters(shops);
    expect(centers.map((c) => c.county).sort()).toEqual([...new Set(shops.map((s) => s.county).filter((c) => c !== '全台'))].sort());
    expect(centers.find((c) => c.county === '台北市')!.center.lat).toBeCloseTo(25.04, 1);
  });
});

describe('網址參數', () => {
  it('resultsPath 與 parseSearch 可互轉', () => {
    const state = {
      origin: { lat: 24.1, lng: 120.6, label: '台中 文心路' },
      radiusKm: 5 as const,
      service: 'tire' as const,
      filters: { ...DEFAULT_FILTERS, openNow: true, open24h: true },
    };
    const qs = resultsPath(state).split('?')[1];
    expect(parseSearch(new URLSearchParams(qs))).toEqual(state);
  });
});

describe('isInTaiwan（在國外定位時改請使用者選縣市）', () => {
  it('台灣本島、離島都算', () => {
    for (const p of [
      { lat: 25.0375, lng: 121.5637 }, // 台北
      { lat: 22.0, lng: 120.75 }, // 墾丁
      { lat: 23.57, lng: 119.58 }, // 澎湖
      { lat: 24.43, lng: 118.32 }, // 金門
      { lat: 26.16, lng: 119.95 }, // 馬祖
    ]) expect(isInTaiwan(p)).toBe(true);
  });

  it('國外不算', () => {
    expect(isInTaiwan({ lat: 37.3349, lng: -122.009 })).toBe(false); // 美國加州
    expect(isInTaiwan({ lat: 35.68, lng: 139.76 })).toBe(false); // 東京
    expect(isInTaiwan({ lat: 22.32, lng: 114.17 })).toBe(false); // 香港
  });

  it('所有店家的座標都在台灣', () => {
    expect(shops.filter((s) => s.lat != null && !isInTaiwan({ lat: s.lat, lng: s.lng! })).map((s) => s.name)).toEqual([]);
  });
});

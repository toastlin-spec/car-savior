import { describe, expect, it } from 'vitest';
import shopsJson from '../../data/shops.json';
import type { Shop } from '../../types';
import { compareResults, countyCenters, distanceKm, searchShops } from '../geo';
import { DEFAULT_FILTERS, parseSearch, resultsPath } from '../searchParams';

const shops = shopsJson as Shop[];
const base: Shop = {
  id: 'X', name: 'X', brand: '個體戶', services: ['glass'], county: '台中市', address: 'A', phone: '0900-000-000',
  phoneNote: null, lat: null, lng: null, placeId: null, rating: null, reviewCount: null, ratingSource: null,
  priceText: null, priceFrom: null, hours: null, onsite: false, onsiteNote: null, note: null, source: null, dataDate: '2026-12-02',
};

describe('distanceKm', () => {
  it('台北車站到高雄車站約 297 公里', () => {
    const d = distanceKm({ lat: 25.0478, lng: 121.517 }, { lat: 22.6394, lng: 120.3025 });
    expect(d).toBeGreaterThan(290);
    expect(d).toBeLessThan(305);
  });
  it('同一點距離為 0', () => {
    expect(distanceKm({ lat: 24, lng: 121 }, { lat: 24, lng: 121 })).toBe(0);
  });
});

describe('searchShops', () => {
  const taichung = { lat: 24.1477, lng: 120.6736 }; // 台中市區

  it('只回傳半徑內、依距離由近到遠（同 1 公里級距內評分高者優先）', () => {
    const { results } = searchShops(shops, taichung, { service: 'glass', radiusKm: 10, filters: DEFAULT_FILTERS });
    expect(results.length).toBeGreaterThan(3);
    for (const r of results) expect(r.distanceKm).toBeLessThanOrEqual(10);
    for (let i = 1; i < results.length; i++) {
      expect(Math.floor(results[i].distanceKm)).toBeGreaterThanOrEqual(Math.floor(results[i - 1].distanceKm));
    }
  });

  it('半徑內沒有店家時自動放寬到 20 公里', () => {
    const one = [{ ...base, lat: 24.0, lng: 121.0 }];
    const near = { lat: 24.12, lng: 121.0 }; // 約 13 公里
    const res = searchShops(one, near, { service: 'glass', radiusKm: 10, filters: DEFAULT_FILTERS });
    expect(res.expandedToKm).toBe(20);
    expect(res.results).toHaveLength(1);
  });

  it('篩選：可到府／有公開價／4.5 星以上', () => {
    const list = [
      { ...base, id: 'a', lat: 24, lng: 121, onsite: true },
      { ...base, id: 'b', lat: 24, lng: 121, priceFrom: 1000 },
      { ...base, id: 'c', lat: 24, lng: 121, rating: 4.6 },
    ];
    const o = { lat: 24, lng: 121 };
    const ids = (f: Partial<typeof DEFAULT_FILTERS>) =>
      searchShops(list, o, { service: 'glass', radiusKm: 5, filters: { ...DEFAULT_FILTERS, ...f } }).results.map((r) => r.shop.id);
    expect(ids({ onsite: true })).toEqual(['a']);
    expect(ids({ hasPrice: true })).toEqual(['b']);
    expect(ids({ highRating: true })).toEqual(['c']);
  });

  it('沒有座標的同縣市店家放進 unlocated', () => {
    const list = [
      { ...base, id: 'a', lat: 24, lng: 121 },
      { ...base, id: 'b' },
      { ...base, id: 'c', county: '台北市' },
    ];
    const res = searchShops(list, { lat: 24, lng: 121 }, { service: 'glass', radiusKm: 5, filters: DEFAULT_FILTERS });
    expect(res.nearestCounty).toBe('台中市');
    expect(res.unlocated.map((s) => s.id)).toEqual(['b']);
  });

  it('不會回傳其他服務類別（例如未來的補胎）', () => {
    const list = [{ ...base, id: 't', services: ['tire' as const], lat: 24, lng: 121 }];
    expect(searchShops(list, { lat: 24, lng: 121 }, { service: 'glass', radiusKm: 5, filters: DEFAULT_FILTERS }).results).toHaveLength(0);
  });
});

describe('compareResults', () => {
  it('同一公里級距內評分高者在前', () => {
    const a = { shop: { ...base, rating: 4.0 }, distanceKm: 2.1 };
    const b = { shop: { ...base, rating: 4.9 }, distanceKm: 2.8 };
    expect(compareResults(a, b)).toBeGreaterThan(0);
  });
  it('評論數少的高分不會壓過評論數多的店', () => {
    const few = { shop: { ...base, rating: 5.0, reviewCount: 1 }, distanceKm: 2.9 };
    const many = { shop: { ...base, rating: 4.3, reviewCount: 31 }, distanceKm: 2.3 };
    expect(compareResults(many, few)).toBeLessThan(0);
  });
  it('不同級距時近的在前，不管評分', () => {
    const a = { shop: { ...base, rating: 3.0 }, distanceKm: 1.2 };
    const b = { shop: { ...base, rating: 5.0 }, distanceKm: 2.2 };
    expect(compareResults(a, b)).toBeLessThan(0);
  });
});

describe('資料完整性', () => {
  it('每間店都有 id、店名、縣市，id 不重複', () => {
    const ids = new Set(shops.map((s) => s.id));
    expect(ids.size).toBe(shops.length);
    for (const s of shops) {
      expect(s.name).toBeTruthy();
      expect(s.county).toBeTruthy();
    }
  });
  it('座標都在台灣本島範圍內', () => {
    for (const s of shops.filter((x) => x.lat != null)) {
      expect(s.lat!).toBeGreaterThan(21.8);
      expect(s.lat!).toBeLessThan(25.4);
      expect(s.lng!).toBeGreaterThan(119.9);
      expect(s.lng!).toBeLessThan(122.1);
    }
  });
  it('每個有店家的縣市都有搜尋中心，且台北市不會偏到內湖', () => {
    const centers = countyCenters(shops);
    expect(centers.map((c) => c.county).sort()).toEqual([...new Set(shops.map((s) => s.county))].sort());
    const taipei = centers.find((c) => c.county === '台北市')!;
    expect(taipei.center.lat).toBeCloseTo(25.04, 1);
  });
});

describe('網址參數', () => {
  it('resultsPath 與 parseSearch 可互轉', () => {
    const state = {
      origin: { lat: 24.1, lng: 120.6, label: '台中 文心路' },
      radiusKm: 5 as const,
      service: 'glass' as const,
      filters: { onsite: true, hasPrice: false, highRating: true },
    };
    const qs = resultsPath(state).split('?')[1];
    expect(parseSearch(new URLSearchParams(qs))).toEqual({ ...state, origin: { ...state.origin } });
  });
});

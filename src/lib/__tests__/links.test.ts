import { describe, expect, it } from 'vitest';
import type { Shop } from '../../types';
import { getShops } from '../shopRepository';
import { directionsUrl, googlePlaceId, mapsLocationUrl, mapsSearchUrl } from '../links';

const PID = 'ChIJ-8zbYpGpQjQR5VZ-b_mhj3I';

const base = getShops('tire').find((s) => s.kind === 'shop')!;
const shop = (patch: Partial<Shop>): Shop => ({ ...base, ...patch });
const params = (url: string | null) => Object.fromEntries(new URL(url!).searchParams);

describe('在地圖上看（不需要金鑰）', () => {
  it('有 place_id：開到這家店', () => {
    const p = params(mapsLocationUrl(shop({ name: '輪胎行', county: '台北市', placeId: PID, lat: 25, lng: 121 })));
    expect(p).toEqual({ api: '1', query: '輪胎行 台北市', query_place_id: PID });
  });

  it('沒有 place_id：用座標，再沒有就用地址', () => {
    expect(params(mapsLocationUrl(shop({ placeId: null, lat: 25.01, lng: 121.46 }))).query).toBe('25.01,121.46');
    expect(params(mapsLocationUrl(shop({ placeId: null, lat: null, lng: null, county: '花蓮縣', address: '中正路1號' }))).query).toBe('花蓮縣中正路1號');
  });

  it('沒有位置資訊（到府服務、地址未公開）就不顯示', () => {
    expect(mapsLocationUrl(shop({ placeId: null, lat: null, lng: null, address: '地址電話未公開' }))).toBeNull();
  });

  it('看評論的連結也帶 place_id', () => {
    expect(params(mapsSearchUrl(shop({ placeId: PID }))).query_place_id).toBe(PID);
  });

  it('純數字的 ID 不是 place_id：在地圖上看改用座標，看評論只用店名搜尋', () => {
    const odd = shop({ name: '輪胎行', county: '台北市', placeId: '744991716708286', lat: 25.01, lng: 121.46 });
    expect(params(mapsLocationUrl(odd)).query).toBe('25.01,121.46');
    expect(params(mapsSearchUrl(odd))).toEqual({ api: '1', query: '輪胎行 台北市' });
  });

  it('現有店家幾乎都有地圖連結', () => {
    const shops = getShops().filter((s) => s.kind === 'shop');
    expect(shops.filter((s) => !mapsLocationUrl(s)).length).toBeLessThanOrEqual(2);
  });
});

describe('導航', () => {
  it('有 place_id：目的地顯示店名，導到 Google 登記的店家', () => {
    const p = params(directionsUrl(shop({ name: '輪胎行', county: '台北市', placeId: PID, lat: 25, lng: 121 })));
    expect(p).toEqual({ api: '1', travelmode: 'driving', destination: '輪胎行 台北市', destination_place_id: PID });
  });

  it('沒有 place_id：用座標，再沒有就用地址，都沒有就不能導航', () => {
    expect(params(directionsUrl(shop({ placeId: null, lat: 25.01, lng: 121.46 }))).destination).toBe('25.01,121.46');
    expect(params(directionsUrl(shop({ placeId: null, lat: null, lng: null, county: '花蓮縣', address: '中正路1號' }))).destination).toBe('花蓮縣中正路1號');
    expect(directionsUrl(shop({ placeId: null, lat: null, lng: null, address: '到府服務無實體店址' }))).toBeNull();
  });

  it('純數字的 ID 不當作 place_id，改用座標導航', () => {
    const p = params(directionsUrl(shop({ placeId: '744991716708286', lat: 25.01, lng: 121.46 })));
    expect(p.destination).toBe('25.01,121.46');
    expect(p.destination_place_id).toBeUndefined();
  });
});

describe('googlePlaceId', () => {
  it('只接受 Google 的 place_id 格式', () => {
    expect(googlePlaceId(shop({ placeId: PID }))).toBe(PID);
    expect(googlePlaceId(shop({ placeId: '744991716708286' }))).toBeNull();
    expect(googlePlaceId(shop({ placeId: null }))).toBeNull();
  });

  it('資料裡的 place_id 不是英數字串就是純數字，沒有其他格式', () => {
    const ids = getShops().map((s) => s.placeId).filter((id): id is string => !!id);
    expect(ids.every((id) => /^ChIJ[\w-]+$/.test(id) || /^\d+$/.test(id))).toBe(true);
    expect(getShops().filter((s) => googlePlaceId(s)).length).toBeGreaterThanOrEqual(300);
  });
});

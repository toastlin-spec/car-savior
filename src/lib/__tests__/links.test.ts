import { describe, expect, it } from 'vitest';
import type { Shop } from '../../types';
import { getShops } from '../shopRepository';
import { mapsLocationUrl, mapsSearchUrl } from '../links';

const base = getShops('tire').find((s) => s.kind === 'shop')!;
const shop = (patch: Partial<Shop>): Shop => ({ ...base, ...patch });
const params = (url: string | null) => Object.fromEntries(new URL(url!).searchParams);

describe('在地圖上看（不需要金鑰）', () => {
  it('有 place_id：開到這家店', () => {
    const p = params(mapsLocationUrl(shop({ name: '輪胎行', county: '台北市', placeId: 'ChIJabc', lat: 25, lng: 121 })));
    expect(p).toEqual({ api: '1', query: '輪胎行 台北市', query_place_id: 'ChIJabc' });
  });

  it('沒有 place_id：用座標，再沒有就用地址', () => {
    expect(params(mapsLocationUrl(shop({ placeId: null, lat: 25.01, lng: 121.46 }))).query).toBe('25.01,121.46');
    expect(params(mapsLocationUrl(shop({ placeId: null, lat: null, lng: null, county: '花蓮縣', address: '中正路1號' }))).query).toBe('花蓮縣中正路1號');
  });

  it('沒有位置資訊（到府服務、地址未公開）就不顯示', () => {
    expect(mapsLocationUrl(shop({ placeId: null, lat: null, lng: null, address: '地址電話未公開' }))).toBeNull();
  });

  it('看評論的連結也帶 place_id', () => {
    expect(params(mapsSearchUrl(shop({ placeId: 'ChIJxyz' }))).query_place_id).toBe('ChIJxyz');
  });

  it('現有店家幾乎都有地圖連結', () => {
    const shops = getShops().filter((s) => s.kind === 'shop');
    expect(shops.filter((s) => !mapsLocationUrl(s)).length).toBeLessThanOrEqual(2);
  });
});

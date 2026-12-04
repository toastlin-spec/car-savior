import { afterEach, describe, expect, it, vi } from 'vitest';
import { getHighwayTow, getInsurers, loadMyInsurer, regionOf, saveMyInsurer, towForRegion, towKmLabel } from '../rescue';
import type { Insurer } from '../../types';

const TAIPEI = { lat: 25.0375, lng: 121.5637 };
const TAICHUNG = { lat: 24.1477, lng: 120.6736 };
const KAOHSIUNG = { lat: 22.6273, lng: 120.3014 };
const HUALIEN = { lat: 23.9871, lng: 121.6015 };

describe('國道路段推估', () => {
  it('依所在縣市推估北／中／南；花東沒有國道', () => {
    expect(regionOf(TAIPEI)).toBe('north');
    expect(regionOf(TAICHUNG)).toBe('central');
    expect(regionOf(KAOHSIUNG)).toBe('south');
    expect(regionOf(HUALIEN)).toBeNull();
  });

  it('有位置時同路段業者由近到遠', () => {
    const south = towForRegion(getHighwayTow(), 'south', KAOHSIUNG);
    expect(south.length).toBeGreaterThan(3);
    expect(south.every((t) => t.regions.includes('south'))).toBe(true);
    expect(south[0].county).toBe('高雄市');
  });

  it('沒有位置時依北到南排列，每一段都有業者', () => {
    for (const r of ['north', 'central', 'south', 'n5'] as const) {
      expect(towForRegion(getHighwayTow(), r).length).toBeGreaterThan(0);
    }
  });
});

describe('保險公司', () => {
  it('免費拖吊摘要', () => {
    const base = getInsurers()[0];
    const label = (towKm: Insurer['towKm']) => towKmLabel({ ...base, towKm });
    expect(label({ min: 20, max: 100, unlimited: true })).toBe('拖吊 20–100 公里・部分不限');
    expect(label({ min: 20, max: 20, unlimited: false })).toBe('拖吊 20 公里');
    expect(label(null)).toBeNull();
  });

  describe('我的保險公司', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('存名稱、讀回 id；名稱對不到時當作沒設定', () => {
      const store = new Map<string, string>();
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      });
      const target = getInsurers()[3];
      saveMyInsurer(target.id);
      expect(store.get('carsavior.myInsurer')).toBe(target.name);
      expect(loadMyInsurer()).toBe(target.id);
      store.set('carsavior.myInsurer', '已經不存在的公司');
      expect(loadMyInsurer()).toBeNull();
      saveMyInsurer(null);
      expect(store.has('carsavior.myInsurer')).toBe(false);
    });

    it('存取被擋（私密瀏覽）時不出錯', () => {
      vi.stubGlobal('localStorage', {
        getItem: () => { throw new Error('blocked'); },
        setItem: () => { throw new Error('blocked'); },
        removeItem: () => { throw new Error('blocked'); },
      });
      expect(loadMyInsurer()).toBeNull();
      expect(() => saveMyInsurer(getInsurers()[0].id)).not.toThrow();
    });
  });
});

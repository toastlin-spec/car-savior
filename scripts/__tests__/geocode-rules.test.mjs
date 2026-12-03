import { describe, expect, it } from 'vitest';
import { norm, sameAddress, districtOf, isAccepted } from '../geocode-rules.mjs';

describe('地址比對', () => {
  it('簡體字、臺／台統一', () => {
    expect(norm('桃园市龍潭區')).toBe('桃園市龍潭區');
    expect(norm('臺中市 南屯區')).toBe('台中市南屯區');
  });
  it('路名＋門牌相同才算同地址', () => {
    expect(sameAddress('桃園市龍潭區民族路370巷11號', '325桃园市龍潭區三林里民族路370巷11號')).toBe(true);
    expect(sameAddress('新北市林口區仁愛路二段383號之8', '244新北市林口区南势里仁爱路二段383號之8')).toBe(true);
    expect(sameAddress('高雄市左營區文學路106-1號', '813高雄市左營區菜公里文學路106號')).toBe(true);
    expect(sameAddress('新北市新店區溪園路87號', '231新北市新店區信義里中興路三段255號')).toBe(false);
    expect(sameAddress('台中市梧棲區', '435臺中市梧棲區中華路二段682號')).toBe(false); // 沒門牌不猜
  });
  it('取出鄉鎮市區', () => {
    expect(districtOf('台中市和平區東關路三段2號之15', '台中市')).toBe('和平區');
    expect(districtOf('彰化縣員林市明倫路189號', '彰化縣')).toBe('員林市');
  });
});

describe('是否採用 Google 比對', () => {
  const entry = { placeId: 'A', confidence: 'high', lat: 25, lng: 121 };
  it('沒有人工判斷時看信心', () => {
    expect(isAccepted('k', entry, {})).toBe(true);
    expect(isAccepted('k', { ...entry, confidence: 'medium' }, {})).toBe(true);
    expect(isAccepted('k', { ...entry, confidence: 'low' }, {})).toBe(false);
    expect(isAccepted('k', { confidence: 'none' }, {})).toBe(false);
  });
  it('人工判斷優先', () => {
    expect(isAccepted('k', entry, { k: { decision: 'reject' } })).toBe(false);
    expect(isAccepted('k', { ...entry, confidence: 'low' }, { k: { decision: 'accept', placeId: 'A' } })).toBe(true);
  });
  it('沒有座標（例如 Google 已移除地點）就不採用', () => {
    expect(isAccepted('k', { ...entry, lat: null }, {})).toBe(false);
  });
  it('Google 換了一家（place_id 不同）時，舊判斷失效', () => {
    expect(isAccepted('k', { ...entry, placeId: 'B', confidence: 'low' }, { k: { decision: 'accept', placeId: 'A' } })).toBe(false);
  });
});

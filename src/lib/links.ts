import type { Shop } from '../types';

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** 有地址可用的店家（排除「地址未公開」之類） */
export const hasUsableAddress = (shop: Shop) => !/未公開|未查得|無實體/.test(shop.address);

/**
 * 只回傳 Google Places 的 place_id（ChIJ… 這類英數字串）。
 * 原始試算表有些是 15～16 位純數字（不是 place_id，Google 地圖不認得），當作沒有。
 */
export function googlePlaceId(shop: Shop): string | null {
  const id = shop.placeId?.trim();
  return id && /^[\w-]{20,}$/.test(id) && /[A-Za-z]/.test(id) ? id : null;
}

/**
 * Google 地圖導航連結（Maps URLs，免費、不耗 API 額度；手機上會直接開 Google Maps App）。
 * 有 place_id 時目的地顯示店名，並導到 Google 登記的入口；沒有時用座標或地址。
 */
export function directionsUrl(shop: Shop): string | null {
  const p = new URLSearchParams({ api: '1', travelmode: 'driving' });
  const placeId = googlePlaceId(shop);
  if (placeId) {
    p.set('destination', `${shop.name} ${shop.county}`);
    p.set('destination_place_id', placeId);
  } else if (shop.lat != null && shop.lng != null) {
    p.set('destination', `${shop.lat},${shop.lng}`);
  } else if (hasUsableAddress(shop)) {
    p.set('destination', `${shop.county}${shop.address}`);
  } else {
    return null;
  }
  return `https://www.google.com/maps/dir/?${p}`;
}

const MAPS_SEARCH = 'https://www.google.com/maps/search/?';

/** 在 Google 地圖查看店家（看評論、照片）。有 place_id 時直接開到這家店 */
export function mapsSearchUrl(shop: Shop): string {
  const p = new URLSearchParams({ api: '1', query: `${shop.name} ${shop.county}` });
  const placeId = googlePlaceId(shop);
  if (placeId) p.set('query_place_id', placeId);
  return MAPS_SEARCH + p;
}

/**
 * 「在地圖上看」：不需要 API 金鑰，開 Google 地圖 App（或網頁）顯示店家位置。
 * 優先用 place_id（顯示店名與評論），其次座標（地圖上的釘子），最後地址。
 */
export function mapsLocationUrl(shop: Shop): string | null {
  if (googlePlaceId(shop)) return mapsSearchUrl(shop);
  if (shop.lat != null && shop.lng != null) return MAPS_SEARCH + new URLSearchParams({ api: '1', query: `${shop.lat},${shop.lng}` });
  if (hasUsableAddress(shop)) return MAPS_SEARCH + new URLSearchParams({ api: '1', query: `${shop.county}${shop.address}` });
  return null;
}

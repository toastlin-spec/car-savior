import type { Shop } from '../types';

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** 有地址可用的店家（排除「地址未公開」之類） */
export const hasUsableAddress = (shop: Shop) => !/未公開|未查得|無實體/.test(shop.address);

/**
 * Google 地圖導航連結（Maps URLs，免費、不耗 API 額度；手機上會直接開 Google Maps App）。
 * 有 place_id 時帶上，能精準指到店家。
 */
export function directionsUrl(shop: Shop): string | null {
  const p = new URLSearchParams({ api: '1', travelmode: 'driving' });
  if (shop.lat != null && shop.lng != null) {
    p.set('destination', `${shop.lat},${shop.lng}`);
  } else if (hasUsableAddress(shop)) {
    p.set('destination', `${shop.county}${shop.address}`);
  } else {
    return null;
  }
  return `https://www.google.com/maps/dir/?${p}`;
}

/** 在 Google 地圖查看店家（看評論、照片） */
export function mapsSearchUrl(shop: Shop): string {
  const p = new URLSearchParams({ api: '1', query: `${shop.name} ${shop.county}` });
  return `https://www.google.com/maps/search/?${p}`;
}

import type { Filters, LatLng, ServiceType, Shop, ShopResult } from '../types';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Haversine 公式：兩點球面距離（公里） */
export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export const HIGH_RATING = 4.5;
export const EXPAND_RADIUS_KM = 20;
export const PAGE_SIZE = 20;

export function matchesFilters(shop: Shop, f: Filters): boolean {
  if (f.onsite && !shop.onsite) return false;
  if (f.hasPrice && shop.priceFrom == null) return false;
  if (f.highRating && (shop.rating == null || shop.rating < HIGH_RATING)) return false;
  return true;
}

/**
 * 排序用的評分：依評論數加權（貝氏平均），避免「5.0 分只有 1 則」壓過「4.3 分有 31 則」。
 * 先假設每間店有 PRIOR_COUNT 則 PRIOR_RATING 分的評論，評論越多越接近真實分數。
 */
const PRIOR_RATING = 4.0;
const PRIOR_COUNT = 5;
export function weightedRating(shop: Shop): number {
  if (shop.rating == null) return 0;
  const n = shop.reviewCount ?? 1;
  return (shop.rating * n + PRIOR_RATING * PRIOR_COUNT) / (n + PRIOR_COUNT);
}

/**
 * 排序：距離優先。以 1 公里為一級距，同一級距內評分高、有公開價者在前，最後再比距離。
 * 這樣「近一點點但評分低」不會永遠壓過「稍遠但評分高」，距離仍是第一順位。
 */
export function compareResults(a: ShopResult, b: ShopResult): number {
  const bandA = Math.floor(a.distanceKm);
  const bandB = Math.floor(b.distanceKm);
  if (bandA !== bandB) return bandA - bandB;
  const ratingA = weightedRating(a.shop);
  const ratingB = weightedRating(b.shop);
  if (ratingA !== ratingB) return ratingB - ratingA;
  const priceA = a.shop.priceFrom != null ? 1 : 0;
  const priceB = b.shop.priceFrom != null ? 1 : 0;
  if (priceA !== priceB) return priceB - priceA;
  return a.distanceKm - b.distanceKm;
}

export interface SearchResult {
  results: ShopResult[];
  /** 原本半徑內沒有店家、自動放寬時為放寬後的半徑 */
  expandedToKm: number | null;
  radiusKm: number;
  /** 推定所在縣市（最近一間有座標店家的縣市） */
  nearestCounty: string | null;
  /** 同縣市但沒有座標、無法算距離的店家 */
  unlocated: Shop[];
}

export function searchShops(
  shops: Shop[],
  origin: LatLng,
  opts: { service: ServiceType; radiusKm: number; filters: Filters },
): SearchResult {
  const ofService = shops.filter((s) => s.services.includes(opts.service));
  const located: ShopResult[] = ofService
    .filter((s): s is Shop & LatLng => s.lat != null && s.lng != null)
    .map((s) => ({ shop: s, distanceKm: distanceKm(origin, s) }));

  const nearest = located.reduce<ShopResult | null>(
    (best, r) => (!best || r.distanceKm < best.distanceKm ? r : best),
    null,
  );
  const nearestCounty = nearest?.shop.county ?? null;

  const filtered = located.filter((r) => matchesFilters(r.shop, opts.filters));
  let radius = opts.radiusKm;
  let results = filtered.filter((r) => r.distanceKm <= radius);
  let expandedToKm: number | null = null;
  if (results.length === 0 && radius < EXPAND_RADIUS_KM) {
    radius = EXPAND_RADIUS_KM;
    results = filtered.filter((r) => r.distanceKm <= radius);
    expandedToKm = EXPAND_RADIUS_KM;
  }
  results.sort(compareResults);

  const unlocated = nearestCounty
    ? ofService.filter((s) => s.lat == null && s.county === nearestCounty && matchesFilters(s, opts.filters))
    : [];

  return { results, expandedToKm, radiusKm: opts.radiusKm, nearestCounty, unlocated };
}

/**
 * 定位失敗時「選縣市」用的搜尋中心：縣市政府附近（約略位置）。
 * 不用店家平均座標，因為有些縣市只有一兩間店有座標，平均點會偏到角落。
 */
export const COUNTY_SEATS: Record<string, LatLng> = {
  台北市: { lat: 25.0375, lng: 121.5637 },
  新北市: { lat: 25.012, lng: 121.465 },
  基隆市: { lat: 25.1316, lng: 121.7445 },
  桃園市: { lat: 24.9937, lng: 121.301 },
  新竹市: { lat: 24.804, lng: 120.9715 },
  新竹縣: { lat: 24.827, lng: 121.0128 },
  苗栗縣: { lat: 24.565, lng: 120.8205 },
  台中市: { lat: 24.1618, lng: 120.6469 },
  彰化縣: { lat: 24.0758, lng: 120.5443 },
  南投縣: { lat: 23.902, lng: 120.6907 },
  雲林縣: { lat: 23.699, lng: 120.526 },
  嘉義市: { lat: 23.48, lng: 120.4491 },
  嘉義縣: { lat: 23.4588, lng: 120.293 },
  台南市: { lat: 22.992, lng: 120.185 },
  高雄市: { lat: 22.6205, lng: 120.312 },
  屏東縣: { lat: 22.683, lng: 120.488 },
  宜蘭縣: { lat: 24.73, lng: 121.763 },
  花蓮縣: { lat: 23.991, lng: 121.611 },
  台東縣: { lat: 22.756, lng: 121.144 },
};

/** 有店家的縣市及其搜尋中心（依 COUNTY_SEATS 的北到南順序；沒列到的縣市用店家平均座標）。 */
export function countyCenters(shops: Shop[]): { county: string; center: LatLng }[] {
  const acc = new Map<string, { lat: number; lng: number; n: number }>();
  for (const s of shops) {
    const a = acc.get(s.county) ?? { lat: 0, lng: 0, n: 0 };
    if (s.lat != null && s.lng != null) {
      a.lat += s.lat;
      a.lng += s.lng;
      a.n += 1;
    }
    acc.set(s.county, a);
  }
  const order = Object.keys(COUNTY_SEATS);
  const rank = (county: string) => (order.includes(county) ? order.indexOf(county) : order.length);
  return [...acc.entries()]
    .map(([county, a]) => ({
      county,
      center: COUNTY_SEATS[county] ?? (a.n ? { lat: a.lat / a.n, lng: a.lng / a.n } : null),
    }))
    .filter((c): c is { county: string; center: LatLng } => c.center != null)
    .sort((x, y) => rank(x.county) - rank(y.county));
}

export function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} 公尺` : `${km.toFixed(1)} 公里`;
}

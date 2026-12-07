import type { Filters, LatLng, ServiceType, Shop } from '../types';
import type { OpenStatus } from './hours';
import { isNight, openStatus, parseHours } from './hours';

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

// 台灣本島（含澎湖、綠島、蘭嶼）、金門、馬祖
const TAIWAN_BOXES: [number, number, number, number][] = [
  [21.8, 25.4, 119.2, 122.1],
  [24.35, 24.6, 118.1, 118.5],
  [25.9, 26.4, 119.85, 120.55],
];
/** 是否在台灣（店家資料只有台灣；在國外定位時請使用者改選縣市） */
export const isInTaiwan = ({ lat, lng }: LatLng) =>
  TAIWAN_BOXES.some(([s, n, w, e]) => lat >= s && lat <= n && lng >= w && lng <= e);
export const OUTSIDE_TAIWAN = '你的位置不在台灣。車主救星目前只收錄台灣的店家，請改用下方的「選擇所在縣市」。';

export const HIGH_RATING = 4.5;
export const EXPAND_RADIUS_KM = 20;
/** 夜間 24 小時店面很少，搜尋範圍放寬到 30 公里 */
export const NIGHT_24H_RADIUS_KM = 30;
export const PAGE_SIZE = 20;

export interface ShopResult {
  shop: Shop;
  distanceKm: number;
  status: OpenStatus;
  /** 超出原本半徑、因為夜間 24 小時才列入 */
  beyondRadius?: boolean;
}

const hoursCache = new Map<string, ReturnType<typeof parseHours>>();
export function statusOf(shop: Shop, now: Date): OpenStatus {
  if (shop.businessStatus === 'CLOSED_TEMPORARILY') return { state: 'paused', label: '暫時歇業？先致電確認', approximate: false };
  if (shop.open24h !== 'no' && !shop.hours) return openStatus(parseHours('24小時'), now);
  const key = shop.hours ?? '';
  if (!hoursCache.has(key)) hoursCache.set(key, parseHours(shop.hours));
  return openStatus(hoursCache.get(key) ?? null, now);
}

export function matchesFilters(shop: Shop, f: Filters, status?: OpenStatus): boolean {
  if (f.onsite && !shop.onsite) return false;
  if (f.hasPrice && shop.priceFrom == null) return false;
  if (f.highRating && (shop.rating == null || shop.rating < HIGH_RATING)) return false;
  if (f.open24h && shop.open24h === 'no') return false;
  if (f.openNow && !(status && (status.state === 'open' || status.state === 'closing'))) return false;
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

/** 營業中 → 時間未知 → 已打烊 */
const STATUS_GROUP = { open: 0, closing: 0, unknown: 1, paused: 1, closed: 2 } as const;

/**
 * 排序：先看營業狀態（營業中優先），再看距離。
 * 距離以 1 公里為一級距，同一級距內評分高、有公開價者在前，最後再比距離。
 */
export function compareResults(a: ShopResult, b: ShopResult): number {
  const ga = STATUS_GROUP[a.status.state];
  const gb = STATUS_GROUP[b.status.state];
  if (ga !== gb) return ga - gb;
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
  night: boolean;
  /** 推定所在縣市（最近一間有座標店家的縣市） */
  nearestCounty: string | null;
  /** 同縣市但沒有座標、無法算距離的店家 */
  unlocated: Shop[];
  /** 到場救援（依服務縣市）、原廠救援、官方專線 */
  rescue: Shop[];
  oem: Shop[];
  hotline: Shop[];
}

const isOpenish = (s: OpenStatus) => s.state === 'open' || s.state === 'closing';

export function searchShops(
  allShops: Shop[],
  origin: LatLng,
  opts: { service: ServiceType; radiusKm: number; filters: Filters; now?: Date },
): SearchResult {
  const now = opts.now ?? new Date();
  const night = isNight(now);
  const ofService = allShops.filter((s) => s.services.includes(opts.service));
  const places = ofService.filter((s) => s.kind === 'shop' && s.businessStatus !== 'CLOSED_PERMANENTLY');

  // 推定縣市：用所有服務、所有種類中最近的有座標點
  let nearestCounty: string | null = null;
  let best = Infinity;
  for (const s of allShops) {
    if (s.lat == null || s.lng == null || s.county === '全台') continue;
    const d = distanceKm(origin, { lat: s.lat, lng: s.lng });
    if (d < best) {
      best = d;
      nearestCounty = s.county;
    }
  }

  const located: ShopResult[] = places
    .filter((s) => s.lat != null && s.lng != null)
    .map((s) => ({ shop: s, distanceKm: distanceKm(origin, { lat: s.lat!, lng: s.lng! }), status: statusOf(s, now) }))
    .filter((r) => matchesFilters(r.shop, opts.filters, r.status));

  let radius = opts.radiusKm;
  const within = (r: ShopResult) =>
    r.distanceKm <= radius ||
    // 夜間：24 小時店面放寬到 30 公里
    (night && r.shop.open24h !== 'no' && isOpenish(r.status) && r.distanceKm <= NIGHT_24H_RADIUS_KM);
  let results = located.filter(within);
  let expandedToKm: number | null = null;
  if (results.length === 0 && radius < EXPAND_RADIUS_KM) {
    radius = EXPAND_RADIUS_KM;
    results = located.filter(within);
    expandedToKm = EXPAND_RADIUS_KM;
  }
  results = results.map((r) => (r.distanceKm > radius ? { ...r, beyondRadius: true } : r)).sort(compareResults);

  const unlocated = nearestCounty
    ? places.filter((s) => s.lat == null && s.county === nearestCounty && matchesFilters(s, opts.filters, statusOf(s, now)))
    : [];

  const inArea = (s: Shop) => !!s.serviceArea && (s.serviceArea.includes('全台') || (!!nearestCounty && s.serviceArea.includes(nearestCounty)));
  // 在地救援排前面，全台性的排後面
  const rescue = ofService
    .filter((s) => s.kind === 'rescue' && inArea(s))
    .sort((a, b) => Number(a.serviceArea!.includes('全台')) - Number(b.serviceArea!.includes('全台')));
  const oem = ofService.filter((s) => s.kind === 'oem');
  const hotline = ofService.filter((s) => s.kind === 'hotline');

  return { results, expandedToKm, radiusKm: opts.radiusKm, night, nearestCounty, unlocated, rescue, oem, hotline };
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
    if (s.county === '全台') continue;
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

/** 服務類別。新增補胎時：在 SERVICES 把 tire 設為 available，並匯入補胎店家資料即可。 */
export type ServiceType = 'glass' | 'tire';

export interface ServiceInfo {
  label: string;
  shortLabel: string;
  available: boolean;
  /** 該服務的價格欄位名稱，例如「修補價格」 */
  priceLabel: string;
}

export const SERVICES: Record<ServiceType, ServiceInfo> = {
  glass: { label: '前檔玻璃修補', shortLabel: '玻璃修補', available: true, priceLabel: '修補價格' },
  tire: { label: '補胎・爆胎救援', shortLabel: '補胎', available: false, priceLabel: '補胎價格' },
};

export interface Shop {
  id: string;
  name: string;
  brand: string;
  services: ServiceType[];
  county: string;
  address: string;
  phone: string | null;
  phoneNote: string | null;
  lat: number | null;
  lng: number | null;
  placeId: string | null;
  rating: number | null;
  reviewCount: number | null;
  /** 評分來源：Google / Facebook / PRO360 / 第三方網站 */
  ratingSource: string | null;
  priceText: string | null;
  priceFrom: number | null;
  hours: string | null;
  onsite: boolean;
  onsiteNote: string | null;
  note: string | null;
  source: string | null;
  /** 資料查核日期 */
  dataDate: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Origin extends LatLng {
  label: string;
}

export interface Filters {
  onsite: boolean;
  hasPrice: boolean;
  highRating: boolean;
}

export interface ShopResult {
  shop: Shop;
  distanceKm: number;
}

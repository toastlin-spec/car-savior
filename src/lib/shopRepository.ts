import type { ServiceType, Shop } from '../types';
import allShops from '../data/shops.json';

/**
 * 店家資料來源。原型階段讀打包進 App 的 JSON（由 npm run data 從 CSV 產生）；
 * 之後改接後端（例如 Supabase + PostGIS）時只要換掉這個檔案，畫面程式不用動。
 */
const ALL_SHOPS = allShops as Shop[];

export function getShops(service?: ServiceType): Shop[] {
  return service ? ALL_SHOPS.filter((s) => s.services.includes(service)) : ALL_SHOPS;
}

/** 只算「店面」（不含救援、原廠、專線） */
export const countPlaces = (service: ServiceType) => getShops(service).filter((s) => s.kind === 'shop').length;

export function getShop(id: string): Shop | undefined {
  return ALL_SHOPS.find((s) => s.id === id);
}

export function dataDateOf(service: ServiceType): string {
  return getShops(service)[0]?.dataDate ?? '';
}

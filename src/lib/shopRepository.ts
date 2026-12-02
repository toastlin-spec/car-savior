import type { ServiceType, Shop } from '../types';
import glassShops from '../data/shops.json';

/**
 * 店家資料來源。原型階段讀打包進 App 的 JSON；
 * 之後改接後端（例如 Supabase + PostGIS）時只要換掉這個檔案，畫面程式不用動。
 */
const ALL_SHOPS = glassShops as Shop[];

export function getShops(service?: ServiceType): Shop[] {
  return service ? ALL_SHOPS.filter((s) => s.services.includes(service)) : ALL_SHOPS;
}

export function getShop(id: string): Shop | undefined {
  return ALL_SHOPS.find((s) => s.id === id);
}

export const DATA_DATE = ALL_SHOPS[0]?.dataDate ?? '';

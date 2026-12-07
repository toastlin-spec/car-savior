// 補座標的共用規則：地址正規化、人工判斷、是否採用 Google 比對結果
import { existsSync, readFileSync } from 'node:fs';

export const CACHE = 'data/geocode-cache.json';
export const DECISIONS = 'data/geocode-decisions.json';

// Google 偶爾回傳簡體字或「台灣省」格式的地址，比對前先統一
const S2T = { 园: '園', 区: '區', 爱: '愛', 势: '勢', 门: '門', 东: '東', 华: '華', 兴: '興', 龙: '龍', 义: '義',
  丰: '豐', 广: '廣', 县: '縣', 乡: '鄉', 镇: '鎮', 号: '號', 楼: '樓', 罗: '羅', 凤: '鳳', 阳: '陽', 长: '長',
  湾: '灣', 国: '國', 庄: '莊', 云: '雲', 宁: '寧', 关: '關', 圣: '聖', 汉: '漢', 乐: '樂', 济: '濟' };
export const norm = (s) => (s ?? '').replace(/[一-鿿]/g, (ch) => S2T[ch] ?? ch).replace(/臺/g, '台').replace(/\s/g, '');

/** 路名（含段）與門牌號 */
export function addressParts(address) {
  const a = norm(address);
  const road = a.match(/([^\d區鄉鎮市里村]{1,8}?(?:大道|路|街)(?:[一二三四五六七八九十]+段)?)/)?.[1] ?? null;
  const number = a.match(/(\d+)(?:[-之]\d+)?號/)?.[1] ?? null;
  return { road, number };
}

/** 縣市後面的鄉鎮市區，例如「台中市和平區…」→「和平區」 */
export function districtOf(address, county) {
  const a = norm(address);
  const rest = a.startsWith(norm(county)) ? a.slice(norm(county).length) : a;
  return rest.match(/^(.{1,3}?[區鄉鎮市])/)?.[1] ?? null;
}

/** 地址是否對得上：路名＋門牌都在 Google 地址裡 */
export function sameAddress(rowAddress, googleAddress) {
  const { road, number } = addressParts(rowAddress);
  const g = norm(googleAddress);
  if (!road || !number) return false;
  return g.includes(road.replace(/^.*?[區鄉鎮市里村]/, '')) && new RegExp(`(^|\\D)${number}([-之附]\\d+)?號`).test(g);
}

export const loadDecisions = () => (existsSync(DECISIONS) ? JSON.parse(readFileSync(DECISIONS, 'utf8')) : {});

/**
 * 是否採用 Google 的比對結果（座標、place_id、營業狀態）。
 * 人工判斷優先，但只在 Google 回傳的仍是當時判斷的那個 place_id 時才算數；否則看信心高低。
 */
export function isAccepted(key, entry, decisions) {
  if (!entry || entry.confidence === 'none' || entry.lat == null) return false;
  const d = decisions[key];
  if (d && (!d.placeId || d.placeId === entry.placeId)) return d.decision === 'accept';
  return entry.confidence === 'high' || entry.confidence === 'medium';
}

/** Google Places 的 place_id（ChIJ… 英數字串）。原始試算表有些是 15～16 位純數字，不是 place_id */
export const isGooglePlaceId = (id) => !!id && /^[\w-]{20,}$/.test(id) && /[A-Za-z]/.test(id);

/**
 * 有座標、只補 place_id 的比對是否採用。
 * 用錯會把車主導到別家店，所以只自動採用高信心；中信心要人工判斷（data/geocode-decisions.json）。
 */
export function isPlaceIdAccepted(key, entry, decisions) {
  if (!entry?.placeId) return false;
  const d = decisions[key];
  if (d && (!d.placeId || d.placeId === entry.placeId)) return d.decision === 'accept';
  return entry.confidence === 'high';
}

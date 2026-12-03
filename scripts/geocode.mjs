// 用 Google Places API (New) 文字搜尋，幫沒有座標的店家找位置。
// 結果存在 data/geocode-cache.json（已查過的不會重查），再由 npm run data 合併進 App 資料。
//
// 用法：npm run geocode            查詢所有缺座標的店家
//       npm run geocode -- --limit 5   只查前 5 筆（試跑）
// 金鑰：在雲端環境由 Network secret 自動帶入 X-Goog-Api-Key；
//       在自己電腦執行時，設定環境變數 GOOGLE_PLACES_API_KEY。
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readCsv, shopKey } from './csv.mjs';

const CACHE = 'data/geocode-cache.json';
const REVIEW = 'data/geocode-review.csv';
const ENDPOINT = 'https://places.googleapis.com/v1/places:searchText';
// 只要 Pro 等級欄位（位置、名稱、地址、營業狀態），不抓評分，費用較低
const FIELD_MASK = 'places.id,places.displayName,places.formattedAddress,places.location,places.businessStatus';
const SOURCES = [
  { service: 'glass', file: 'data/shops-glass.csv' },
  { service: 'tire', file: 'data/shops-tire.csv' },
];
const NOT_A_PLACE = new Set(['24h救援', '原廠救援', '官方救援']);

const args = process.argv.slice(2);
const limit = args.includes('--limit') ? Number(args[args.indexOf('--limit') + 1]) : Infinity;
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};

const norm = (s) => (s ?? '').replace(/臺/g, '台').replace(/\s/g, '');
const GENERIC = /有限公司|汽車百貨|汽車服務中心|汽車|輪胎行|輪胎館|輪胎|商行|門市|旗艦館|服務中心|專業|直營|[店館]|[（）()｜|_\-－・\s]/g;
const core = (name) => norm(name).replace(GENERIC, '');

function bigramDice(a, b) {
  const grams = (s) => { const g = new Map(); for (let i = 0; i < s.length - 1; i++) g.set(s.slice(i, i + 2), (g.get(s.slice(i, i + 2)) ?? 0) + 1); return g; };
  const A = grams(a), B = grams(b);
  let inter = 0; for (const [k, v] of A) inter += Math.min(v, B.get(k) ?? 0);
  const total = Math.max(a.length - 1, 0) + Math.max(b.length - 1, 0);
  return total ? (2 * inter) / total : 0;
}

/** 路名（含段）與門牌號 */
function addressParts(address) {
  const a = norm(address);
  const road = a.match(/([^\d區鄉鎮市里村]{1,8}?(?:大道|路|街)(?:[一二三四五六七八九十]+段)?)/)?.[1] ?? null;
  const number = a.match(/(\d+)(?:[-之]\d+)?號/)?.[1] ?? null;
  return { road, number };
}

function score(row, place) {
  const addr = norm(place.formattedAddress);
  const countyOk = row['縣市'] === '全台' || addr.includes(norm(row['縣市']));
  const nameSim = Math.max(
    bigramDice(core(row['店名']), core(place.displayName?.text)),
    core(place.displayName?.text) && core(row['店名']).includes(core(place.displayName?.text)) ? 0.8 : 0,
    core(row['店名']) && core(place.displayName?.text).includes(core(row['店名'])) ? 0.8 : 0,
  );
  const { road, number } = addressParts(row['地址']);
  const roadOk = !!road && addr.includes(road);
  const numberOk = roadOk && !!number && new RegExp(`(^|\\D)${number}([-之]\\d+)?號`).test(addr);
  let confidence = 'low';
  if (countyOk && (nameSim >= 0.5 || numberOk)) confidence = 'high';
  else if (countyOk && (roadOk || nameSim >= 0.3)) confidence = 'medium';
  return { confidence, nameSim: Math.round(nameSim * 100) / 100, countyOk, roadOk, numberOk };
}

async function searchText(textQuery) {
  const headers = { 'Content-Type': 'application/json', 'X-Goog-FieldMask': FIELD_MASK };
  if (process.env.GOOGLE_PLACES_API_KEY) headers['X-Goog-Api-Key'] = process.env.GOOGLE_PLACES_API_KEY;
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify({ textQuery, languageCode: 'zh-TW', regionCode: 'TW', pageSize: 3 }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`HTTP ${res.status}：${body?.error?.message ?? JSON.stringify(body).slice(0, 200)}`);
  return body.places ?? [];
}

const RANK = { high: 3, medium: 2, low: 1 };
const todo = [];
for (const src of SOURCES) {
  for (const row of readCsv(src.file)) {
    const hasCoord = row['緯度'] && !/未/.test(row['緯度']);
    if (hasCoord || NOT_A_PLACE.has(row['類型'])) continue;
    const key = shopKey(src.service, row['店名'], row['縣市']);
    if (cache[key]) continue;
    todo.push({ key, row });
  }
}
console.log(`需要查詢 ${todo.length} 筆${Number.isFinite(limit) ? `（本次只查 ${Math.min(limit, todo.length)} 筆）` : ''}`);

let done = 0;
for (const { key, row } of todo.slice(0, limit)) {
  const address = row['地址'].replace(/（[^）]*）|\([^)]*\)|地址未查得|地址未公開|詳細地址未公開|門牌未公開|未公開|未查得/g, '');
  const county = row['縣市'] === '全台' ? '' : row['縣市'];
  const textQuery = `${row['店名']} ${county}${address.startsWith(county) ? address.slice(county.length) : address}`.trim();
  try {
    const places = await searchText(textQuery);
    const scored = places.map((p) => ({ p, s: score(row, p) }))
      .sort((a, b) => RANK[b.s.confidence] - RANK[a.s.confidence] || b.s.nameSim - a.s.nameSim);
    const best = scored[0];
    cache[key] = best
      ? {
          query: textQuery,
          placeId: best.p.id, matchedName: best.p.displayName?.text ?? null, matchedAddress: best.p.formattedAddress ?? null,
          lat: best.p.location?.latitude ?? null, lng: best.p.location?.longitude ?? null,
          businessStatus: best.p.businessStatus ?? null, ...best.s, fetchedAt: new Date().toISOString().slice(0, 10),
        }
      : { query: textQuery, confidence: 'none', fetchedAt: new Date().toISOString().slice(0, 10) };
    done++;
    const c = cache[key];
    console.log(`[${c.confidence.padEnd(6)}] ${row['店名']} → ${c.matchedName ?? '（查無結果）'}｜${c.matchedAddress ?? ''}`);
  } catch (e) {
    console.error(`✗ ${row['店名']}：${e.message}`);
    if (/HTTP (401|403)/.test(e.message)) { console.error('金鑰沒有帶到或沒有權限，先停止。'); break; }
  }
  writeFileSync(CACHE, JSON.stringify(cache, null, 1) + '\n');
  await new Promise((r) => setTimeout(r, 120));
}

// 輸出人工檢查清單：信心低、查無結果、Google 標示歇業
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const lines = [['店名', '縣市', '原地址', '信心', 'Google店名', 'Google地址', '營業狀態', '查詢字串'].join(',')];
for (const [key, c] of Object.entries(cache)) {
  if (c.confidence === 'high' && c.businessStatus === 'OPERATIONAL') continue;
  if (c.confidence === 'medium' && c.businessStatus === 'OPERATIONAL') continue;
  const [, name, county] = key.split('|');
  lines.push([name, county, c.query, c.confidence, c.matchedName, c.matchedAddress, c.businessStatus, c.query].map(esc).join(','));
}
writeFileSync(REVIEW, '﻿' + lines.join('\n') + '\n');
const tally = Object.values(cache).reduce((t, c) => ((t[c.confidence] = (t[c.confidence] ?? 0) + 1), t), {});
console.log(`\n本次查詢 ${done} 筆；累計：${JSON.stringify(tally)}`);
console.log(`需人工確認的清單 → ${REVIEW}（高／中信心會自動套用，請執行 npm run data）`);

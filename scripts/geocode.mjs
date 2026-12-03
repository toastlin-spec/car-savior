// 用 Google Places API (New) 文字搜尋，幫沒有座標的店家找位置。
// 結果存在 data/geocode-cache.json（已查過的不會重查），再由 npm run data 合併進 App 資料。
//
// 用法：npm run geocode                 查詢所有缺座標的店家
//       npm run geocode -- --limit 5     只查前 5 筆（試跑）
//       npm run geocode -- --refresh     重查超過 20 天的座標（Google 條款：座標最多保存 30 天）
//       npm run geocode -- --refresh 0   全部重查
// 金鑰：在雲端環境由 Network secret 自動帶入 X-Goog-Api-Key；
//       在自己電腦執行時，設定環境變數 GOOGLE_PLACES_API_KEY。
//
// 流程：
//   1. 用「店名＋地址」查 Google 店家，依縣市、店名相似度、路名門牌給高／中／低信心
//   2. 人工判斷寫在 data/geocode-decisions.json（accept / reject），優先於信心高低
//   3. 不採用、但原資料有完整門牌的店家，改用「只查地址」取得座標（不帶 Google 的營業狀態）
//   4. 需要人工看的列在 data/geocode-review.csv
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readCsv, shopKey } from './csv.mjs';
import { CACHE, norm, addressParts, districtOf, sameAddress, loadDecisions, isAccepted } from './geocode-rules.mjs';

// Node 內建 fetch 預設不走 HTTPS_PROXY；有設代理時（例如雲端環境）以 NODE_USE_ENV_PROXY=1 重新執行
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, ['--no-warnings', ...process.argv.slice(1)], {
    stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  });
  process.exit(r.status ?? 1);
}

const REVIEW = 'data/geocode-review.csv';
const ENDPOINT = 'https://places.googleapis.com/v1/places:searchText';
const DETAILS = 'https://places.googleapis.com/v1/places/';
// 只要 Pro 等級欄位（位置、名稱、地址、營業狀態），不抓評分，費用較低
const FIELD_MASK = 'places.id,places.displayName,places.formattedAddress,places.location,places.businessStatus';
const SOURCES = [
  { service: 'glass', file: 'data/shops-glass.csv' },
  { service: 'tire', file: 'data/shops-tire.csv' },
];
const NOT_A_PLACE = new Set(['24h救援', '原廠救援', '官方救援']);

const args = process.argv.slice(2);
const argValue = (flag, fallback) => {
  const i = args.indexOf(flag);
  if (i < 0) return null;
  const v = Number(args[i + 1]);
  return Number.isFinite(v) ? v : fallback;
};
const limit = argValue('--limit', Infinity) ?? Infinity;
const refreshDays = argValue('--refresh', 20);
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, 'utf8')) : {};
const decisions = loadDecisions();
const today = () => new Date().toISOString().slice(0, 10);
const save = () => writeFileSync(CACHE, JSON.stringify(cache, null, 1) + '\n');
const pause = () => new Promise((r) => setTimeout(r, 120));

const GENERIC = /有限公司|汽車百貨|汽車服務中心|汽車|輪胎行|輪胎館|輪胎|商行|門市|旗艦館|服務中心|專業|直營|[店館]|[（）()｜|_\-－・\s]/g;
const core = (name) => norm(name).replace(GENERIC, '');

function bigramDice(a, b) {
  const grams = (s) => { const g = new Map(); for (let i = 0; i < s.length - 1; i++) g.set(s.slice(i, i + 2), (g.get(s.slice(i, i + 2)) ?? 0) + 1); return g; };
  const A = grams(a), B = grams(b);
  let inter = 0; for (const [k, v] of A) inter += Math.min(v, B.get(k) ?? 0);
  const total = Math.max(a.length - 1, 0) + Math.max(b.length - 1, 0);
  return total ? (2 * inter) / total : 0;
}

function score(row, place) {
  const addr = norm(place.formattedAddress);
  const district = districtOf(row['地址'], row['縣市']);
  // Google 有時把縣市寫成「台灣省」，這時改看鄉鎮市區
  const countyOk = row['縣市'] === '全台' || addr.includes(norm(row['縣市']))
    || (addr.includes('台灣省') && !!district && addr.includes(district));
  const nameSim = Math.max(
    bigramDice(core(row['店名']), core(place.displayName?.text)),
    core(place.displayName?.text) && core(row['店名']).includes(core(place.displayName?.text)) ? 0.8 : 0,
    core(row['店名']) && core(place.displayName?.text).includes(core(row['店名'])) ? 0.8 : 0,
  );
  const numberOk = sameAddress(row['地址'], place.formattedAddress);
  const { road } = addressParts(row['地址']);
  const roadOk = numberOk || (!!road && addr.includes(road));
  let confidence = 'low';
  if (countyOk && (nameSim >= 0.5 || numberOk)) confidence = 'high';
  else if (countyOk && (roadOk || nameSim >= 0.3)) confidence = 'medium';
  return { confidence, nameSim: Math.round(nameSim * 100) / 100, countyOk, roadOk, numberOk };
}

const headersFor = (fieldMask) => {
  const headers = { 'Content-Type': 'application/json', 'X-Goog-FieldMask': fieldMask };
  if (process.env.GOOGLE_PLACES_API_KEY) headers['X-Goog-Api-Key'] = process.env.GOOGLE_PLACES_API_KEY;
  return headers;
};

async function searchText(textQuery) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: headersFor(FIELD_MASK),
    body: JSON.stringify({ textQuery, languageCode: 'zh-TW', regionCode: 'TW', pageSize: 3 }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`HTTP ${res.status}：${body?.error?.message ?? JSON.stringify(body).slice(0, 200)}`);
  return body.places ?? [];
}

/** 用 place_id 取最新的位置與營業狀態；Google 已移除這個地點時回傳 null */
async function placeDetails(placeId) {
  const res = await fetch(`${DETAILS}${encodeURIComponent(placeId)}?languageCode=zh-TW&regionCode=TW`, {
    headers: headersFor(FIELD_MASK.replace(/places\./g, '')),
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 404 || (res.status === 400 && /not found|invalid/i.test(body?.error?.message ?? ''))) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}：${body?.error?.message ?? JSON.stringify(body).slice(0, 200)}`);
  return body;
}

const cleanAddress = (row) => {
  const address = row['地址'].replace(/（[^）]*）|\([^)]*\)|地址未查得|地址未公開|詳細地址未公開|門牌未公開|未公開|未查得/g, '');
  const county = row['縣市'] === '全台' ? '' : row['縣市'];
  return `${county}${address.startsWith(county) ? address.slice(county.length) : address}`;
};

const rows = [];
for (const src of SOURCES) {
  for (const row of readCsv(src.file)) {
    const hasCoord = row['緯度'] && !/未/.test(row['緯度']);
    if (hasCoord || NOT_A_PLACE.has(row['類型'])) continue;
    rows.push({ key: shopKey(src.service, row['店名'], row['縣市']), row });
  }
}

/* ---------- 0. 重查過期的座標（--refresh） ---------- */
let blocked = false;
if (refreshDays != null) {
  const cutoff = Date.now() - refreshDays * 86400000;
  const stale = rows.filter(({ key }) => cache[key] && Date.parse(cache[key].fetchedAt) <= cutoff).slice(0, limit);
  console.log(`重查 ${refreshDays} 天前（含）的座標：${stale.length} 筆`);
  let refreshed = 0, requeue = 0;
  for (const { key, row } of stale) {
    const c = cache[key];
    if (!isAccepted(key, c, decisions) || !c.placeId) {
      // 沒採用 Google 的：整筆重查（地址推算也一起重查）
      delete cache[key];
      requeue++;
      continue;
    }
    try {
      const p = await placeDetails(c.placeId);
      if (!p) {
        console.log(`[已移除] ${row['店名']}：Google 已找不到這個地點，改用店名重新查`);
        delete cache[key];
        requeue++;
      } else {
        Object.assign(c, {
          matchedName: p.displayName?.text ?? c.matchedName, matchedAddress: p.formattedAddress ?? c.matchedAddress,
          lat: p.location?.latitude ?? null, lng: p.location?.longitude ?? null,
          businessStatus: p.businessStatus ?? null, fetchedAt: today(),
        });
        delete c.addressGeo;
        refreshed++;
        if (c.businessStatus !== 'OPERATIONAL') console.log(`[${c.businessStatus}] ${row['店名']}`);
      }
    } catch (e) {
      console.error(`✗ ${row['店名']}：${e.message}`);
      if (/HTTP (401|403)/.test(e.message)) { console.error('金鑰沒有帶到或沒有權限，先停止。'); blocked = true; break; }
    }
    save();
    await pause();
  }
  console.log(`已更新 ${refreshed} 筆；${requeue} 筆改為重新查詢\n`);
}

/* ---------- 1. 用店名＋地址查 Google 店家 ---------- */
const todo = rows.filter(({ key }) => !cache[key]);
console.log(`需要查詢 ${todo.length} 筆${Number.isFinite(limit) ? `（本次只查 ${Math.min(limit, todo.length)} 筆）` : ''}`);

const RANK = { high: 3, medium: 2, low: 1 };
let done = 0;
for (const { key, row } of (blocked ? [] : todo.slice(0, limit))) {
  const textQuery = `${row['店名']} ${cleanAddress(row)}`.trim();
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
          businessStatus: best.p.businessStatus ?? null, ...best.s, fetchedAt: today(),
        }
      : { query: textQuery, confidence: 'none', fetchedAt: today() };
    done++;
    const c = cache[key];
    console.log(`[${c.confidence.padEnd(6)}] ${row['店名']} → ${c.matchedName ?? '（查無結果）'}｜${c.matchedAddress ?? ''}`);
  } catch (e) {
    console.error(`✗ ${row['店名']}：${e.message}`);
    if (/HTTP (401|403)/.test(e.message)) { console.error('金鑰沒有帶到或沒有權限，先停止。'); blocked = true; break; }
  }
  save();
  await pause();
}

/* ---------- 2. 不採用的店家改用地址推算座標 ---------- */
let byAddress = 0;
if (!blocked) {
  for (const { key, row } of rows) {
    const c = cache[key];
    if (!c || c.addressGeo || isAccepted(key, c, decisions)) continue;
    const { road, number } = addressParts(row['地址']);
    if (!road || !number) continue; // 沒有完整門牌就不猜
    const query = cleanAddress(row);
    try {
      const hit = (await searchText(query)).find((p) => sameAddress(row['地址'], p.formattedAddress)
        && norm(p.formattedAddress).includes(norm(row['縣市'])));
      c.addressGeo = hit
        ? { query, lat: hit.location.latitude, lng: hit.location.longitude, matchedAddress: hit.formattedAddress, fetchedAt: today() }
        : { query, lat: null, lng: null, fetchedAt: today() };
      byAddress++;
      console.log(`[地址  ] ${row['店名']} → ${hit ? hit.formattedAddress : '（地址查不到）'}`);
    } catch (e) {
      console.error(`✗ ${row['店名']}（地址）：${e.message}`);
      if (/HTTP (401|403)/.test(e.message)) break;
    }
    save();
    await pause();
  }
}

/* ---------- 3. 人工檢查清單 ---------- */
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const lines = [['店名', '縣市', '結果', '說明', 'Google店名', 'Google地址', '營業狀態', '地址推算', '查詢字串'].join(',')];
const tally = { google: 0, address: 0, none: 0 };
for (const { key } of rows) {
  const c = cache[key];
  if (!c) continue;
  const accepted = isAccepted(key, c, decisions);
  const addrOk = !accepted && c.addressGeo?.lat != null;
  tally[accepted ? 'google' : addrOk ? 'address' : 'none']++;
  const decided = decisions[key] && (!decisions[key].placeId || decisions[key].placeId === c.placeId);
  const needsLook = !accepted || c.businessStatus !== 'OPERATIONAL' || (c.confidence === 'medium' && !decided);
  if (!needsLook) continue;
  const [, name, county] = key.split('|');
  const result = accepted ? '採用 Google' : addrOk ? '用地址推算' : '沒有座標';
  const why = decided ? decisions[key].note : `信心：${c.confidence}`;
  lines.push([name, county, result, why, c.matchedName, c.matchedAddress, c.businessStatus,
    c.addressGeo?.matchedAddress ?? '', c.query].map(esc).join(','));
}
writeFileSync(REVIEW, '﻿' + lines.join('\n') + '\n');
console.log(`\n本次查詢店家 ${done} 筆、地址 ${byAddress} 筆`);
const notQueried = rows.filter(({ key }) => !cache[key]).length;
console.log(`缺座標的 ${rows.length} 筆 → 採用 Google ${tally.google}、用地址推算 ${tally.address}、仍沒有座標 ${tally.none}${notQueried ? `、尚未查詢 ${notQueried}` : ''}`);
console.log(`需人工確認的清單 → ${REVIEW}；接著執行 npm run data`);

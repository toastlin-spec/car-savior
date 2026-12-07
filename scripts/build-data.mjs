// 把玻璃、補胎兩份 CSV（＋Google 查到的座標快取）合併成 App 用的 src/data/shops.json，
// 並把道路救援的兩份 CSV 整理成 src/data/insurers.json、src/data/highway-tow.json
// 用法：npm run data
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readCsv, shopKey } from './csv.mjs';
import { loadDecisions, isAccepted, isGooglePlaceId, isPlaceIdAccepted } from './geocode-rules.mjs';
import { parseInsurer, parseTowRows } from './rescue-data.mjs';

const OUT = 'src/data/shops.json';
const RESCUE = {
  insurers: { file: 'data/rescue-insurers.csv', out: 'src/data/insurers.json', dataDate: '2026-12-04' },
  tow: { file: 'data/rescue-highway-tow.csv', out: 'src/data/highway-tow.json', dataDate: '2026-12-04' },
};
const GEOCODE_CACHE = 'data/geocode-cache.json';
const SOURCES = [
  { service: 'glass', file: 'data/shops-glass.csv', dataDate: '2026-12-02', idPrefix: 'SHOP' },
  { service: 'tire', file: 'data/shops-tire.csv', dataDate: '2026-12-03', idPrefix: 'TIRE' },
];

const COUNTIES = ['台北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '台中市', '彰化縣', '南投縣',
  '雲林縣', '嘉義市', '嘉義縣', '台南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '台東縣'];
const UNKNOWN = /^(未公開|未查得)$/;
const isUnknown = (v) => !v || UNKNOWN.test(v);
const num = (v) => (isUnknown(v) || Number.isNaN(Number(v)) ? null : Number(v));
const text = (v) => (isUnknown(v) ? null : v);
const phoneOf = (v) => (/^[\d-]+$/.test(v ?? '') ? v : null);
// 試算表的 place_id 欄有些是純數字（不是 Google 的 place_id），當作沒有
const placeIdOf = (v) => (isGooglePlaceId(text(v)) ? text(v) : null);

const geocode = existsSync(GEOCODE_CACHE) ? JSON.parse(readFileSync(GEOCODE_CACHE, 'utf8')) : {};
const decisions = loadDecisions();

function withGeocode(shop, key) {
  const g = geocode[key];
  if (shop.lat != null) {
    // 原資料有座標：座標照用，只補 Google 的 place_id（導航顯示店名）與營業狀態
    if (!shop.placeId && g?.mode === 'placeId' && isPlaceIdAccepted(key, g, decisions)) {
      return { ...shop, placeId: g.placeId, coordSource: 'data', businessStatus: g.businessStatus ?? null };
    }
    return { ...shop, coordSource: 'data', businessStatus: null };
  }
  // 只有採用的 Google 比對才帶入 place_id 與營業狀態；不是同一家的不能把「歇業」套到這家店
  if (g && g.mode !== 'placeId' && isAccepted(key, g, decisions)) {
    return { ...shop, lat: g.lat, lng: g.lng, placeId: shop.placeId ?? g.placeId, coordSource: 'google', businessStatus: g.businessStatus ?? null };
  }
  if (g?.addressGeo?.lat != null) {
    return { ...shop, lat: g.addressGeo.lat, lng: g.addressGeo.lng, coordSource: 'address', businessStatus: null };
  }
  return { ...shop, coordSource: null, businessStatus: null };
}

/** 依備註與 Google 營業狀態產生「要顯眼提醒」的警示（中性措辭，不轉述指控內容） */
function warningsOf(note, businessStatus) {
  const w = [];
  if (/暫時歇業/.test(note) || businessStatus === 'CLOSED_TEMPORARILY') w.push('Google 地圖顯示「暫時歇業」，出發前務必先致電確認。');
  if (/(停業|暫停營業)傳聞/.test(note)) w.push('有停業傳聞（未證實），出發前請先致電確認。');
  if (/警示|指控/.test(note)) w.push('有消費者反映報價爭議，施工前請先確認補胎與換胎價格。');
  if (businessStatus === 'CLOSED_PERMANENTLY') w.push('Google 地圖顯示「永久歇業」。');
  return w;
}

/** App 上不顯示含指控內容的原始備註（完整內容保留在 CSV） */
// 備註給車主看：拿掉指控、已由 warnings 顯示的句子、與內部查核用語
const publicNote = (note) => {
  if (!note || /指控/.test(note)) return null;
  const kept = note.split(/[；;]/).map((s) => s.trim())
    .filter((s) => s && !/歇業|停業|暫停營業|警示|Places(未驗證|營業時間|查無)/.test(s))
    .map((s) => s.replace(/^另/, '另有電話 ').replace(/Places/g, 'Google 地圖'));
  return kept.length ? kept.join('；') : null;
};

/* ---------- 玻璃 ---------- */
function glassShop(r, i, src) {
  const rating = num(r['Google評分']);
  const note = r['備註'] ?? '';
  const ratingSource = rating == null ? null
    : /PRO360/.test(note) ? 'PRO360' : /FB/.test(note) ? 'Facebook' : /findglocal|第三方/.test(note) ? '第三方網站' : 'Google';
  const base = {
    id: r.shop_id || `${src.idPrefix}-${String(i + 1).padStart(4, '0')}`,
    name: r['店名'], brand: r['品牌'], category: r['品牌'] === '個體戶' ? null : r['品牌'],
    services: ['glass'], kind: 'shop',
    county: r['縣市'], address: r['地址'],
    phone: phoneOf(r['電話']), phoneNote: phoneOf(r['電話']) ? null : text(r['電話']),
    lat: num(r['緯度']), lng: num(r['經度']), placeId: placeIdOf(r['place_id']),
    rating, reviewCount: num(r['評論數']), ratingSource,
    priceText: text(r['修補價格']), priceFrom: num(r['價格下限(NT$)']),
    hours: text(r['營業時間']), open24h: 'no', serviceArea: null,
    onsite: (r['到府服務'] ?? '').startsWith('是'), onsiteNote: text(r['到府服務']),
    memberOnly: false,
    note: publicNote(text(note)), source: text(r['資料來源']), dataDate: src.dataDate,
  };
  const shop = withGeocode(base, shopKey('glass', r['店名'], r['縣市']));
  return { ...shop, warnings: warningsOf(note, shop.businessStatus) };
}

/* ---------- 補胎 ---------- */
const KIND = { '24h救援': 'rescue', '原廠救援': 'oem', '官方救援': 'hotline' };
const CHAINS = ['輪胎大師', '馳加', '車麗屋', '好市多', '車寶貝', '旭益', '車之輪', '金弘笙', '新焦點', '固特異', '普利司通', 'Goodyear', 'Maxxis', 'BestDrive'];
const CHAIN_NAME = { Goodyear: '固特異', Maxxis: '瑪吉斯', BestDrive: '馬牌' };
const ONSITE = /(?<!無)(外出|出車|道路救援)/;

function serviceAreaOf(county, ...texts) {
  if (county === '全台') return ['全台'];
  const t = texts.join(' ');
  const area = new Set([county]);
  for (const c of COUNTIES) if (t.includes(c.slice(0, 2))) area.add(c);
  if (/大台中|台中全區/.test(t)) area.add('台中市');
  return COUNTIES.filter((c) => area.has(c));
}

function open24hOf(r) {
  const flag = r['是否24小時'] ?? '';
  if (!flag.startsWith('是')) return 'no';
  const all = `${flag} ${r['營業時間']} ${r['備註']}`;
  // 「官網自稱」視為官方明文；店家口頭自稱、未驗證、歇業／停業傳聞、舊資料一律當「自稱」
  return /(?<!官網)自稱|未驗證|暫時歇業|停業|暫停營業|舊資料/.test(all) ? 'claimed' : 'verified';
}

function priceFromOf(price) {
  if (!price || /行情/.test(price)) return null; // 「一般行情」不是這間店的價格
  const m = price?.match(/NT\$\s?(\d[\d,]*)/);
  return m ? Number(m[1].replace(/,/g, '')) : null;
}

function tireShop(r, i, src) {
  const kind = KIND[r['類型']] ?? 'shop';
  const note = r['備註'] ?? '';
  const price = text(r['補胎價格']);
  const chain = CHAINS.find((c) => r['店名'].includes(c));
  const rating = num(r['Google評分']);
  const onsite = kind === 'shop' && ONSITE.test(`${r['店名']} ${note} ${price ?? ''}`);
  const base = {
    id: `${src.idPrefix}-${String(i + 1).padStart(4, '0')}`,
    name: r['店名'], brand: chain ? (CHAIN_NAME[chain] ?? chain) : '個體戶', category: r['類型'],
    // 到場救援、原廠救援、官方專線同時出現在「補胎」與「道路救援」
    services: kind === 'shop' ? ['tire'] : ['tire', 'rescue'], kind,
    county: r['縣市'], address: r['地址'],
    phone: phoneOf(r['電話']), phoneNote: null,
    lat: num(r['緯度']), lng: num(r['經度']), placeId: placeIdOf(r['place_id']),
    rating, reviewCount: num(r['評論數']), ratingSource: rating == null ? null : 'Google',
    priceText: price, priceFrom: priceFromOf(price),
    hours: text(r['營業時間']), open24h: open24hOf(r),
    serviceArea: kind === 'shop' ? null : serviceAreaOf(r['縣市'], r['地址'], note),
    onsite, onsiteNote: onsite ? '可外出補胎（請先致電確認範圍與車馬費）' : null,
    memberOnly: /須會員/.test(note),
    note: publicNote(text(note)), source: 'Google 地圖／官網／社群', dataDate: src.dataDate,
  };
  const shop = kind === 'shop'
    ? withGeocode(base, shopKey('tire', r['店名'], r['縣市']))
    : { ...base, coordSource: base.lat != null ? 'data' : null, businessStatus: null };
  return { ...shop, warnings: warningsOf(note, shop.businessStatus) };
}

const shops = [];
for (const src of SOURCES) {
  readCsv(src.file).forEach((r, i) => shops.push(src.service === 'glass' ? glassShop(r, i, src) : tireShop(r, i, src)));
}

const ids = new Set();
for (const s of shops) {
  if (ids.has(s.id)) throw new Error(`重複的 id：${s.id}`);
  ids.add(s.id);
}
writeFileSync(OUT, JSON.stringify(shops, null, 1) + '\n');

for (const src of SOURCES) {
  const list = shops.filter((s) => s.services.includes(src.service));
  const places = list.filter((s) => s.kind === 'shop');
  const located = places.filter((s) => s.lat != null);
  const google = located.filter((s) => s.coordSource === 'google').length;
  const byAddress = located.filter((s) => s.coordSource === 'address').length;
  const withId = places.filter((s) => s.placeId).length;
  console.log(`${src.service}: ${list.length} 筆（店面 ${places.length}，有座標 ${located.length}，其中 Google 比對 ${google}、地址推算 ${byAddress}；有 Google 店家編號 ${withId}；救援／專線 ${list.length - places.length}）`);
}
console.log(`→ ${OUT}`);

/* ---------- 道路救援：產險公司、國道特約拖吊 ---------- */
const insurers = readCsv(RESCUE.insurers.file).map((r, i) => parseInsurer(r, i, RESCUE.insurers.dataDate));
writeFileSync(RESCUE.insurers.out, JSON.stringify(insurers, null, 1) + '\n');
const towRows = readCsv(RESCUE.tow.file);
const tow = parseTowRows(towRows, RESCUE.tow.dataDate);
writeFileSync(RESCUE.tow.out, JSON.stringify(tow, null, 1) + '\n');
console.log(`rescue: 產險公司 ${insurers.length} 家 → ${RESCUE.insurers.out}`);
console.log(`rescue: 國道拖吊 ${towRows.length} 列合併為 ${tow.length} 家（${tow.filter((t) => t.needsCheck).length} 家電話有兩個版本）→ ${RESCUE.tow.out}`);

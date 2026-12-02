// 把店家 CSV（Excel 匯出格式）轉成 App 用的 shops.json。
// 用法：node scripts/csv-to-json.mjs <input.csv> <output.json> [service=glass] [dataDate=2026-12-02]
import { readFileSync, writeFileSync } from 'node:fs';

const [input, output, service = 'glass', dataDate = '2026-12-02'] = process.argv.slice(2);
if (!input || !output) {
  console.error('用法：node scripts/csv-to-json.mjs <input.csv> <output.json> [service] [dataDate]');
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f !== '')) rows.push(row);
  return rows;
}

const UNKNOWN = /未公開|未查得/;
const num = (v) => (v === '' || UNKNOWN.test(v) || Number.isNaN(Number(v)) ? null : Number(v));
const text = (v) => (v && !/^(未公開|未查得)$/.test(v) ? v : null);

function ratingSource(note) {
  if (/PRO360/.test(note)) return 'PRO360';
  if (/FB/.test(note)) return 'Facebook';
  if (/findglocal|第三方/.test(note)) return '第三方網站';
  return 'Google';
}

const [header, ...body] = parseCsv(readFileSync(input, 'utf8').replace(/^﻿/, ''));
const col = (name) => {
  const i = header.indexOf(name);
  if (i < 0) throw new Error(`CSV 缺少欄位：${name}`);
  return i;
};
const C = Object.fromEntries(
  ['shop_id', '店名', '品牌', '縣市', '地址', '電話', 'Google評分', '評論數', '修補價格', '緯度', '經度',
    'place_id', '備註', '營業時間', '到府服務', '價格下限(NT$)', '資料來源'].map((n) => [n, col(n)]),
);

const shops = body.map((r) => {
  const note = r[C['備註']] ?? '';
  const rating = num(r[C['Google評分']]);
  const phone = r[C['電話']];
  return {
    id: r[C.shop_id],
    name: r[C['店名']],
    brand: r[C['品牌']],
    services: [service],
    county: r[C['縣市']],
    address: r[C['地址']],
    phone: /^[\d-]+$/.test(phone) ? phone : null,
    phoneNote: /^[\d-]+$/.test(phone) ? null : text(phone),
    lat: num(r[C['緯度']]),
    lng: num(r[C['經度']]),
    placeId: text(r[C.place_id]),
    rating,
    reviewCount: num(r[C['評論數']]),
    ratingSource: rating == null ? null : ratingSource(note),
    priceText: text(r[C['修補價格']]),
    priceFrom: num(r[C['價格下限(NT$)']]),
    hours: text(r[C['營業時間']]),
    onsite: (r[C['到府服務']] ?? '').startsWith('是'),
    onsiteNote: text(r[C['到府服務']]),
    note: text(note),
    source: text(r[C['資料來源']]),
    dataDate,
  };
});

writeFileSync(output, JSON.stringify(shops, null, 1) + '\n');
const located = shops.filter((s) => s.lat != null).length;
console.log(`已輸出 ${shops.length} 間（有座標 ${located} 間）→ ${output}`);

// 共用：讀取 Excel 匯出的 CSV（含 BOM、雙引號、欄位內換行）
import { readFileSync } from 'node:fs';

export function parseCsv(text) {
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

/** 讀 CSV 成物件陣列（以表頭當 key） */
export function readCsv(path) {
  const [header, ...body] = parseCsv(readFileSync(path, 'utf8').replace(/^﻿/, ''));
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

/** 座標快取的 key：服務＋店名＋縣市（不用流水號，CSV 重新排序也對得上） */
export const shopKey = (service, name, county) => `${service}|${name}|${county}`;

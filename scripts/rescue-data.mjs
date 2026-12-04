// 道路救援資料：產險公司救援專線、國道特約拖吊業者。
// 原始資料是研究彙整（含「待核對」等內部備註），這裡整理成車主看得懂、可以直接撥號的格式。

const PHONE = /0\d[\d-]{6,12}\d/g;
const phonesIn = (text) => (text ?? '').match(PHONE) ?? [];
const norm = (s) => (s ?? '').replace(/臺/g, '台').replace(/\s/g, '');

export const COUNTIES = ['台北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '台中市', '彰化縣', '南投縣',
  '雲林縣', '嘉義市', '嘉義縣', '台南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '台東縣'];

/* ======================= 產險公司 ======================= */

// 這些字眼代表「資料查核過程的說明」，不是給車主看的
const INTERNAL = /Money101|Roo\.?Cash|彙整|App以|App可|疑為|有誤|勿用|待確認|以官網為準|官網現行|台銀公告|另見/;

/** 車主看的注意事項：拿掉查核說明，整理開頭用語 */
export function insurerTips(notes) {
  return (notes ?? '')
    .split(/(?<=。)/)
    .map((s) => s.trim())
    .filter((s) => s && !INTERNAL.test(s))
    .map((s) => s.replace(/^官網明載：/, '').replace(/^另(?=[A-Z])/, '').replace(/([A-Z]+)手冊/, '$1 手冊'));
}

/** 「轉1」→「接通後按 1」 */
export function extOf(ext) {
  if (!ext) return null;
  const t = ext.replace(/客服/g, '').replace(/為道路救援/g, '').replace(/轉(\d)/g, '按 $1 ').replace(/再按/g, ' 再按 ');
  return `接通後${t.replace(/\s+/g, ' ').replace(/\s+([、（）])/g, '$1').trim()}`;
}

/** 免費拖吊條件裡提到的公里數 */
export function towKmOf(text) {
  const km = [...(text ?? '').matchAll(/(\d+)\s*公里/g)].map((m) => Number(m[1]));
  const unlimited = /不限公里/.test(text ?? '');
  if (!km.length && !unlimited) return null;
  return { min: km.length ? Math.min(...km) : null, max: km.length ? Math.max(...km) : null, unlimited };
}

/** 救援專線（第一支為主要）。合作廠商的名稱、備註裡寫「備用」的號碼會標出來 */
export function insurerHotlines(r) {
  const vendorOf = new Map([...(r.rescue_vendor ?? '').matchAll(/([^、（）]+)（(0[\d-]+)）/g)].map((m) => [m[2], m[1].trim()]));
  return phonesIn(r.rescue_hotline).map((number, i) => {
    const backup = i > 0 && (r.notes ?? '').split('。').some((s) => s.includes(number) && /備用/.test(s));
    return { number, label: vendorOf.get(number) ?? (backup ? '備用' : null), primary: i === 0 };
  });
}

export function parseInsurer(r, i, dataDate) {
  return {
    id: `INS-${String(i + 1).padStart(2, '0')}`,
    name: r.company,
    hotlines: insurerHotlines(r),
    customerService: phonesIn(r.customer_service)[0] ?? null,
    ext: extOf(r.rescue_ext),
    hours: r.service_hours || null,
    is24h: /^24\s*小時/.test(r.service_hours ?? ''),
    freeTowing: r.free_towing || null,
    towKm: towKmOf(r.free_towing),
    vendors: r.rescue_vendor || null,
    tips: insurerTips(r.notes),
    source: r.source || null,
    dataDate,
  };
}

/* ======================= 國道特約拖吊 ======================= */

/** 區段對應地區：依名單上各區段業者的所在地整理（區段 7 為國道 5 號），僅供車主挑選參考 */
export const SECTION_REGION = { 1: 'north', 2: 'north', 3: 'central', 4: 'central', 5: 'south', 6: 'south', 7: 'n5' };
export const COUNTY_REGION = {
  台北市: 'north', 新北市: 'north', 基隆市: 'north', 桃園市: 'north', 新竹市: 'north', 新竹縣: 'north',
  苗栗縣: 'central', 台中市: 'central', 彰化縣: 'central', 南投縣: 'central', 雲林縣: 'central',
  嘉義市: 'south', 嘉義縣: 'south', 台南市: 'south', 高雄市: 'south', 屏東縣: 'south', 宜蘭縣: 'n5',
};

function countyOf(county, address) {
  const c = norm(county);
  if (COUNTIES.includes(c)) return c;
  const a = norm(address);
  return COUNTIES.find((x) => a.startsWith(x)) ?? COUNTIES.find((x) => a.startsWith(x.slice(0, 2))) ?? null;
}

/** 「1、7(舊110年PDF)」→ { sections: [1, 7], outdated: [7] } */
export function sectionsOf(districts) {
  const d = districts ?? '';
  const sections = d.replace(/\([^)]*\)/g, '').split(/[、,，\s]+/).map(Number).filter((n) => n >= 1 && n <= 7);
  const outdated = [...d.matchAll(/(\d)\(舊/g)].map((m) => Number(m[1]));
  return { sections, outdated };
}

/** 官方名單同一支電話、同一個地址的列合併成一筆（同公司不同表格、名稱誤植「托吊」等） */
export function parseTowRows(rows, dataDate) {
  const groups = new Map();
  for (const r of rows) {
    const key = `${r.toll_free}|${r.phone}|${norm(r.address)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  let n = 0;
  return [...groups.values()].map((list) => {
    const parsed = list.map((r) => ({ r, ...sectionsOf(r.districts), inSectionTable: /\d/.test(r.source ?? '') }));
    // 區段表上出現的名稱優先；同分時區段多的優先
    parsed.sort((a, b) => Number(b.inSectionTable) - Number(a.inSectionTable) || b.sections.length - a.sections.length);
    const names = [...new Set(parsed.map((p) => p.r.company.replace(/托吊/g, '拖吊')))];
    const sections = [...new Set(parsed.flatMap((p) => p.sections))].sort((a, b) => a - b);
    const outdated = [...new Set(parsed.flatMap((p) => p.outdated))];
    const first = parsed[0].r;
    const notes = list.map((r) => r.notes ?? '').join('；');
    const main = new Set([first.phone, first.toll_free]);
    const altPhones = [...new Set([...notes.matchAll(/(?:市話|免付費)另有版本：(0[\d-]+)/g)].map((m) => m[1]))].filter((p) => !main.has(p));
    const county = countyOf(first.county, first.address);
    const regions = sections.length
      ? [...new Set(sections.map((s) => SECTION_REGION[s]))]
      : [COUNTY_REGION[county]].filter(Boolean);
    return {
      id: `TOW-${String(++n).padStart(2, '0')}`,
      name: names[0],
      aka: names.slice(1),
      county,
      address: first.address.replace(/\s+/g, '').replace(/^臺/, '台'),
      tollFree: first.toll_free || null,
      phone: first.phone || null,
      altPhones,
      sections,
      outdatedSections: outdated,
      inAllTable: list.some((r) => /全區/.test(r.source ?? '')),
      small: list.some((r) => r.small === 'Y'),
      large: list.some((r) => r.large === 'Y'),
      regions,
      // 車主只需要知道「電話有兩個版本」；地址寫法不同不影響撥號
      needsCheck: altPhones.length > 0,
      dataDate,
    };
  });
}

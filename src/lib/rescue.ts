import type { HighwayTow, Insurer, LatLng, TowRegion } from '../types';
import insurersJson from '../data/insurers.json';
import towJson from '../data/highway-tow.json';
import { COUNTY_SEATS, distanceKm } from './geo';

const INSURERS = insurersJson as Insurer[];
const TOW = towJson as HighwayTow[];

export const getInsurers = () => INSURERS;
export const getHighwayTow = () => TOW;
export const rescueDataDate = INSURERS[0]?.dataDate ?? '';

export const REGIONS: { key: TowRegion; label: string }[] = [
  { key: 'north', label: '北部' },
  { key: 'central', label: '中部' },
  { key: 'south', label: '南部' },
  { key: 'n5', label: '國道 5 號' },
];

/** 依名單上各區段業者所在地整理的推估：區段 1–2 北部、3–4 中部、5–6 南部、7 國道 5 號 */
const COUNTY_REGION: Record<string, TowRegion> = {
  台北市: 'north', 新北市: 'north', 基隆市: 'north', 桃園市: 'north', 新竹市: 'north', 新竹縣: 'north',
  苗栗縣: 'central', 台中市: 'central', 彰化縣: 'central', 南投縣: 'central', 雲林縣: 'central',
  嘉義市: 'south', 嘉義縣: 'south', 台南市: 'south', 高雄市: 'south', 屏東縣: 'south', 宜蘭縣: 'n5',
};

export function nearestCounty(p: LatLng): string {
  let best = '';
  let bestKm = Infinity;
  for (const [county, seat] of Object.entries(COUNTY_SEATS)) {
    const d = distanceKm(p, seat);
    if (d < bestKm) {
      bestKm = d;
      best = county;
    }
  }
  return best;
}

/** 使用者位置對應的國道路段；花東沒有國道，回傳 null 讓使用者自己選 */
export const regionOf = (p: LatLng): TowRegion | null => COUNTY_REGION[nearestCounty(p)] ?? null;

const COUNTY_ORDER = Object.keys(COUNTY_SEATS);

/** 某路段的特約拖吊業者：有位置時由近到遠（以業者所在縣市估算），否則由北到南；只跑單一區段的在地業者優先 */
export function towForRegion(list: HighwayTow[], region: TowRegion, origin?: LatLng | null): HighwayTow[] {
  const dist = (t: HighwayTow) => {
    const seat = t.county ? COUNTY_SEATS[t.county] : undefined;
    if (origin && seat) return distanceKm(origin, seat);
    return t.county ? COUNTY_ORDER.indexOf(t.county) * 1000 : Infinity;
  };
  return list
    .filter((t) => t.regions.includes(region))
    .sort((a, b) => dist(a) - dist(b) || a.sections.length - b.sections.length || a.name.localeCompare(b.name, 'zh-Hant'));
}

/** 卡片上的免費拖吊摘要，例如「拖吊 20–100 公里」 */
export function towKmLabel(i: Insurer): string | null {
  const k = i.towKm;
  if (!k) return null;
  if (k.max == null) return k.unlimited ? '部分方案拖吊不限公里' : null;
  const range = k.min != null && k.min !== k.max ? `${k.min}–${k.max}` : `${k.max}`;
  return `拖吊 ${range} 公里${k.unlimited ? '・部分不限' : ''}`;
}

/* ---------- 我的保險公司（只存在這支手機，方便下次直接撥） ---------- */
// 存公司名稱而不是 id：資料表重新排序後 id 會變，名稱不會
const MY_INSURER_KEY = 'carsavior.myInsurer';

export function loadMyInsurer(): string | null {
  try {
    const name = localStorage.getItem(MY_INSURER_KEY);
    return INSURERS.find((i) => i.name === name)?.id ?? null;
  } catch {
    return null;
  }
}

export function saveMyInsurer(id: string | null): void {
  try {
    const name = INSURERS.find((i) => i.id === id)?.name;
    if (name) localStorage.setItem(MY_INSURER_KEY, name);
    else localStorage.removeItem(MY_INSURER_KEY);
  } catch {
    /* 私密瀏覽等情況存不了，不影響使用 */
  }
}

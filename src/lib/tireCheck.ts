/** 補胎版「能不能補？」：保守判斷，胎壁／胎肩一律建議換胎。 */
export type TirePosition = 'tread' | 'shoulder' | 'sidewall';
export type HoleSize = 'small' | 'large';
export type YesNoUnsure = 'no' | 'yes' | 'unsure';
export type Patched = 'none_or_once' | 'twice_plus';

export interface TireAnswers {
  position: TirePosition;
  size: HoleSize;
  bulge: YesNoUnsure;
  droveFlat: YesNoUnsure;
  patched: Patched;
}

export type TireVerdict = 'repair' | 'assess' | 'replace';

export interface TireCheckResult {
  verdict: TireVerdict;
  title: string;
  price: string;
  reasons: string[];
}

export function evaluateTire(a: TireAnswers): TireCheckResult {
  const replace: string[] = [];
  if (a.position === 'sidewall') replace.push('胎壁（側面）受損無法修補，補了也可能在行駛中爆胎。');
  if (a.position === 'shoulder') replace.push('胎肩（胎面和側面的轉角）受力大，修補後不安全。');
  if (a.size === 'large') replace.push('破洞超過 5–6 公釐或是割裂，超出修補範圍。');
  if (a.bulge === 'yes') replace.push('輪胎側面鼓包代表內部簾布層斷裂，隨時可能爆胎。');
  if (a.patched === 'twice_plus') replace.push('同一條輪胎已補過 2 次以上，建議換新。');
  if (replace.length) {
    return { verdict: 'replace', title: '建議換胎，不要硬補', price: '換胎價格依尺寸與品牌差很多，先問清楚品牌和價格', reasons: replace };
  }

  const assess: string[] = [];
  if (a.droveFlat === 'yes') assess.push('沒氣後繼續開，胎壁可能已被壓壞，要拆下來檢查內側才知道能不能補。');
  if (a.droveFlat === 'unsure') assess.push('不確定沒氣後開了多遠，請店家拆胎檢查內側。');
  if (a.bulge === 'unsure') assess.push('不確定有沒有鼓包，請店家檢查。');
  if (assess.length) {
    return { verdict: 'assess', title: '有機會補，請讓店家拆胎檢查', price: '內補 NT$300–600；若需換胎另計', reasons: assess };
  }

  return {
    verdict: 'repair',
    title: '很有機會可以補',
    price: '內補 NT$300–600（外補應急 NT$100–300）',
    reasons: ['胎面中央的小洞、沒有鼓包、沒有失壓續跑，是最適合修補的狀況。建議做「內補」，比外補插膠條耐用。'],
  };
}

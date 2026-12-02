export type Size = 'small' | 'medium' | 'large';
export type Crack = 'none' | 'short' | 'long';
export type Position = 'center' | 'driver' | 'edge';
export type Inner = 'no' | 'yes' | 'unsure';

export interface Answers {
  size: Size;
  crack: Crack;
  position: Position;
  inner: Inner;
}

export type Verdict = 'repair' | 'assess' | 'replace';

export interface CheckResult {
  verdict: Verdict;
  title: string;
  price: string | null;
  reasons: string[];
}

/** 保守判斷：超過門檻寫「請現場評估」，只有明確狀況才判「建議更換」。 */
export function evaluate(a: Answers): CheckResult {
  const reasons: string[] = [];
  if (a.crack === 'long') reasons.push('裂痕超過 15 公分，修補後強度與視線品質難以保證。');
  if (a.inner === 'yes') reasons.push('內層玻璃也受損（從車內摸得到），已穿透夾層膠膜。');
  if (reasons.length) {
    return { verdict: 'replace', title: '可能需要整片更換', price: null, reasons };
  }

  if (a.size === 'large') reasons.push('破損比 50 元硬幣大，要看實際形狀與深度。');
  if (a.position === 'driver') reasons.push('位在駕駛正前方視線區，修補後可能留下輕微痕跡，部分店家會建議更換。');
  if (a.position === 'edge') reasons.push('靠近玻璃邊緣，應力集中、容易延伸，要盡快讓店家檢查。');
  if (a.inner === 'unsure') reasons.push('不確定內層是否受損，店家現場一看就知道。');

  const price =
    a.crack === 'short' ? 'NT$1,500 起（含短裂痕）' : a.size === 'small' ? 'NT$800–1,000' : 'NT$1,000–1,500';

  if (reasons.length) return { verdict: 'assess', title: '有機會修補，請讓店家現場評估', price, reasons };
  return {
    verdict: 'repair',
    title: '很有機會可以修補',
    price,
    reasons: ['破損小、在玻璃中間區域、只傷到外層，是最適合修補的狀況。越早修越好！'],
  };
}

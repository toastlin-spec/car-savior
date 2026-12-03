import { describe, expect, it } from 'vitest';
import { evaluate } from '../selfCheck';

describe('evaluate', () => {
  it('小破損、中間、只傷外層 → 可修補', () => {
    expect(evaluate({ size: 'small', crack: 'none', position: 'center', inner: 'no' }).verdict).toBe('repair');
  });
  it('裂痕超過 15 公分 → 建議更換', () => {
    expect(evaluate({ size: 'small', crack: 'long', position: 'center', inner: 'no' }).verdict).toBe('replace');
  });
  it('內層也破 → 建議更換', () => {
    expect(evaluate({ size: 'medium', crack: 'none', position: 'center', inner: 'yes' }).verdict).toBe('replace');
  });
  it('駕駛視線區 → 現場評估', () => {
    expect(evaluate({ size: 'small', crack: 'none', position: 'driver', inner: 'no' }).verdict).toBe('assess');
  });
  it('有短裂痕 → 價格 1,500 起', () => {
    expect(evaluate({ size: 'medium', crack: 'short', position: 'center', inner: 'no' }).price).toContain('1,500');
  });
});

import { evaluateTire } from '../tireCheck';
import type { TireAnswers } from '../tireCheck';

describe('evaluateTire', () => {
  const ok: TireAnswers = { position: 'tread', size: 'small', bulge: 'no', droveFlat: 'no', patched: 'none_or_once' };
  it('胎面中央小洞 → 可補', () => expect(evaluateTire(ok).verdict).toBe('repair'));
  it('胎壁、胎肩一律建議換胎', () => {
    expect(evaluateTire({ ...ok, position: 'sidewall' }).verdict).toBe('replace');
    expect(evaluateTire({ ...ok, position: 'shoulder' }).verdict).toBe('replace');
  });
  it('大洞、鼓包、補過 2 次 → 換胎', () => {
    expect(evaluateTire({ ...ok, size: 'large' }).verdict).toBe('replace');
    expect(evaluateTire({ ...ok, bulge: 'yes' }).verdict).toBe('replace');
    expect(evaluateTire({ ...ok, patched: 'twice_plus' }).verdict).toBe('replace');
  });
  it('失壓續跑 → 現場評估', () => expect(evaluateTire({ ...ok, droveFlat: 'yes' }).verdict).toBe('assess'));
});

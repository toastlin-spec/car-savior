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

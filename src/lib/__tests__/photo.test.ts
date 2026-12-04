import { describe, expect, it } from 'vitest';
import { isCancel } from '../photo';

describe('拍照：使用者取消不算錯誤', () => {
  it('相機、相簿的取消代碼', () => {
    expect(isCancel({ code: 'OS-PLUG-CAMR-0006', message: "Couldn't take photo because the process was canceled." })).toBe(true);
    expect(isCancel({ code: 'OS-PLUG-CAMR-0020', message: '' })).toBe(true);
    expect(isCancel(new Error('User cancelled photos app'))).toBe(true);
  });
  it('權限被拒、拍照失敗不是取消', () => {
    expect(isCancel({ code: 'OS-PLUG-CAMR-0003', message: 'Camera access was denied' })).toBe(false);
    expect(isCancel({ code: 'OS-PLUG-CAMR-0010', message: 'Failed to take photo' })).toBe(false);
  });
});

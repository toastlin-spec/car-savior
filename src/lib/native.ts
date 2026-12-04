import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core';

/** App（iOS／Android）才會執行的初始設定；網頁版什麼都不做 */
export function initNative(): void {
  if (!Capacitor.isNativePlatform()) return;
  document.documentElement.classList.add('is-native', `is-${Capacitor.getPlatform()}`);
  // 頁首是深藍色，狀態列文字用淺色；底部導覽列跟著頁面明暗（不另外設定）
  SystemBars.setStyle({ style: SystemBarsStyle.Dark, bar: SystemBarType.StatusBar }).catch(() => {});
}

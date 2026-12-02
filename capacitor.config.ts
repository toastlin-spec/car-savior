import type { CapacitorConfig } from '@capacitor/cli';

// 第二階段包成 iOS / Android 時使用：npx cap add ios && npx cap add android
const config: CapacitorConfig = {
  appId: 'tw.carsavior.app',
  appName: '車主救星',
  webDir: 'dist',
};

export default config;

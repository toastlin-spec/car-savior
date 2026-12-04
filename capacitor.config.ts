/// <reference types="@capacitor/splash-screen" />
import type { CapacitorConfig } from '@capacitor/cli';

// App 版：npm run app:sync 後用 Android Studio／Xcode 開 android、ios 資料夾。說明見 docs/app-setup.md
const config: CapacitorConfig = {
  // 上架後就不能改，第一次上傳商店前再確認一次
  appId: 'tw.carsavior.app',
  appName: '車主救星',
  webDir: 'dist',
  backgroundColor: '#0B2545',
  plugins: {
    SplashScreen: {
      launchShowDuration: 600,
      backgroundColor: '#0B2545',
      showSpinner: false,
    },
    SystemBars: {
      // 頁首是深藍色：狀態列用淺色文字
      style: 'DARK',
      initialViewportFitValueHint: 'cover',
    },
  },
};

export default config;

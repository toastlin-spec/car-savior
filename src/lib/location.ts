import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import type { LatLng } from '../types';

/** 取得目前位置：App 內用原生定位（Capacitor），網頁用瀏覽器定位。 */
export async function getCurrentPosition(): Promise<LatLng> {
  if (Capacitor.isNativePlatform()) {
    const perm = await Geolocation.requestPermissions();
    if (perm.location === 'denied') throw new Error('定位權限被拒絕，請到手機設定開啟，或改用輸入地址。');
    const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 });
    return { lat: p.coords.latitude, lng: p.coords.longitude };
  }
  if (!('geolocation' in navigator)) throw new Error('這個瀏覽器不支援定位，請改用輸入地址或選縣市。');
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      (e) =>
        reject(
          new Error(
            e.code === e.PERMISSION_DENIED
              ? '定位權限被拒絕，請在瀏覽器設定允許定位，或改用輸入地址／選縣市。'
              : '目前抓不到位置（訊號不佳或逾時），請再試一次或改用輸入地址／選縣市。',
          ),
        ),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  });
}

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import type { LatLng } from '../types';
import { getCurrentPosition } from '../lib/location';

type Mode = 'checking' | 'system' | 'own';

// Android 用系統的定位按鈕（Google Play 對「找附近」這類一次性精確定位的規定），只查一次
let buttonState: Promise<Mode> | null = null;
function locationButtonMode(): Promise<Mode> {
  if (Capacitor.getPlatform() !== 'android') return Promise.resolve('own');
  buttonState ??= Geolocation.getLocationButtonState().then(
    ({ state }) => (state === 'unavailable' ? 'own' : 'system'),
    () => 'own' as const,
  );
  return buttonState;
}

interface Props {
  /** 自己的按鈕（iOS、網頁、舊版 App）要顯示的內容 */
  children: ReactNode;
  busyLabel?: string;
  className: string;
  /** 系統按鈕的外觀：大按鈕（首頁）或小按鈕（清單上方） */
  variant?: 'cta' | 'small';
  onLocated: (p: LatLng) => void;
  onError: (message: string | null) => void;
}

/**
 * 「用我的位置」按鈕。
 * Android App：系統定位按鈕（文字由系統顯示，例如「使用精確位置」）；
 * iOS App、網頁：原本的按鈕，按下後才詢問定位權限。
 */
export function LocateButton({ children, busyLabel = '定位中…', className, variant = 'cta', onLocated, onError }: Props) {
  const [mode, setMode] = useState<Mode>(() => (Capacitor.getPlatform() === 'android' ? 'checking' : 'own'));
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const handlers = useRef({ onLocated, onError });
  handlers.current = { onLocated, onError };

  useEffect(() => {
    let alive = true;
    void locationButtonMode().then((m) => alive && setMode(m));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (mode !== 'system' || !el) return;
    const onPosition = (e: CustomEvent<{ coords: { latitude: number; longitude: number } }>) =>
      handlers.current.onLocated({ lat: e.detail.coords.latitude, lng: e.detail.coords.longitude });
    const onGrant = (e: CustomEvent<{ granted: boolean }>) => {
      if (!e.detail.granted) handlers.current.onError('沒有取得精確位置，可以改用輸入地址或選縣市。');
      else handlers.current.onError(null);
    };
    const onFail = (e: CustomEvent<{ reason: string; code?: string }>) => {
      console.warn('location-button', e.detail);
      handlers.current.onError('目前抓不到位置（訊號不佳或定位服務關閉），請再試一次或改用輸入地址／選縣市。');
    };
    el.addEventListener('location-position', onPosition as EventListener);
    el.addEventListener('location-grant', onGrant as EventListener);
    el.addEventListener('location-error', onFail as EventListener);
    return () => {
      el.removeEventListener('location-position', onPosition as EventListener);
      el.removeEventListener('location-grant', onGrant as EventListener);
      el.removeEventListener('location-error', onFail as EventListener);
    };
  }, [mode]);

  if (mode === 'system') {
    return <os-location-button ref={ref} className={`os-locate os-locate--${variant}`} text-type="near-my-precise-location" />;
  }

  async function locate() {
    setBusy(true);
    onError(null);
    try {
      onLocated(await getCurrentPosition());
    } catch (e) {
      onError(e instanceof Error ? e.message : '定位失敗，請改用輸入地址或選縣市。');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button className={className} onClick={locate} disabled={busy || mode === 'checking'}>
      {busy ? busyLabel : children}
    </button>
  );
}

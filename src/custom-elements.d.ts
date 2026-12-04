import type { DetailedHTMLProps, HTMLAttributes } from 'react';

// @capacitor/geolocation 9 的 Android 系統定位按鈕（iOS、網頁不顯示）
declare module 'react' {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'os-location-button': DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
        'text-type'?: 'use-precise-location' | 'share-precise-location' | 'near-my-precise-location' | 'near-your-precise-location' | 'precise-location' | 'none';
        timeout?: number;
        'maximum-age'?: number;
      };
    }
  }
}

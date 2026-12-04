import { Capacitor } from '@capacitor/core';
import { Camera, MediaTypeSelection } from '@capacitor/camera';
import { Share } from '@capacitor/share';

/** 拍好或選好的照片：src 給 <img> 顯示；App 內另有檔案位置，網頁則是 File */
export interface PickedPhoto {
  src: string;
  nativeUri?: string;
  file?: File;
}

export const isNativeApp = () => Capacitor.isNativePlatform();

// 使用者自己取消（不算錯誤）：拍照、編輯、錄影、相簿各自的取消代碼
const CANCEL_CODES = ['OS-PLUG-CAMR-0006', 'OS-PLUG-CAMR-0013', 'OS-PLUG-CAMR-0017', 'OS-PLUG-CAMR-0020'];
export function isCancel(e: unknown): boolean {
  const err = e as { code?: string; message?: string } | null;
  return CANCEL_CODES.includes(err?.code ?? '') || /cancel|取消/i.test(err?.message ?? String(e));
}

function photoError(e: unknown): Error {
  const code = (e as { code?: string } | null)?.code;
  if (code === 'OS-PLUG-CAMR-0003') return new Error('沒有相機權限，請到手機「設定」允許車主救星使用相機。');
  if (code === 'OS-PLUG-CAMR-0005') return new Error('沒有相簿權限，請到手機「設定」允許車主救星讀取照片。');
  if (code === 'OS-PLUG-CAMR-0007') return new Error('這支手機沒有可用的相機，可以改從相簿選照片。');
  return new Error('照片沒有拍成功，請再試一次。');
}

/** App 內：用原生相機拍照，或從相簿選一張。取消時回傳 null */
export async function pickNativePhoto(source: 'camera' | 'gallery'): Promise<PickedPhoto | null> {
  try {
    if (source === 'camera') {
      const r = await Camera.takePhoto({ quality: 80, targetWidth: 1600, targetHeight: 1600, correctOrientation: true });
      if (!r.uri) return null;
      return { src: r.webPath ?? Capacitor.convertFileSrc(r.uri), nativeUri: r.uri };
    }
    const { results } = await Camera.chooseFromGallery({ mediaType: MediaTypeSelection.Photo, limit: 1, quality: 80 });
    const r = results[0];
    if (!r?.uri) return null;
    return { src: r.webPath ?? Capacitor.convertFileSrc(r.uri), nativeUri: r.uri };
  } catch (e) {
    if (isCancel(e)) return null;
    throw photoError(e);
  }
}

/** 網頁：<input type="file"> 選到的照片 */
export const photoFromFile = (file: File): PickedPhoto => ({ src: URL.createObjectURL(file), file });

export type ShareResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * 把照片和詢價文字傳出去（LINE、訊息…由使用者在分享選單選）。
 * App：系統分享；網頁：支援分享檔案的手機瀏覽器用 Web Share，不支援就下載照片。
 */
export async function sharePhoto(photo: PickedPhoto, text: string): Promise<ShareResult> {
  try {
    if (photo.nativeUri) {
      await Share.share({ title: '車主救星詢價', text, files: [photo.nativeUri], dialogTitle: '傳給店家' });
      return 'shared';
    }
    if (photo.file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [photo.file] })) {
      await navigator.share({ title: '車主救星詢價', text, files: [photo.file] });
      return 'shared';
    }
  } catch (e) {
    if (isCancel(e) || (e as Error)?.name === 'AbortError') return 'cancelled';
    throw new Error('分享沒有成功，可以改用「下載照片」再自己傳。');
  }
  const ext = photo.file?.name.match(/\.\w+$/)?.[0] ?? '.jpg';
  const a = document.createElement('a');
  a.href = photo.src;
  a.download = `car-savior-${new Date().toISOString().slice(0, 10)}${ext}`;
  document.body.append(a);
  a.click();
  a.remove();
  return 'downloaded';
}

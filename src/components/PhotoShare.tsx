import { useEffect, useRef, useState } from 'react';
import type { ServiceType } from '../types';
import type { PickedPhoto } from '../lib/photo';
import { isNativeApp, photoFromFile, pickNativePhoto, sharePhoto } from '../lib/photo';

const COPY: Record<'glass' | 'tire', { title: string; hint: string; ask: string }> = {
  glass: {
    title: '拍照給店家估價',
    hint: '拍破損特寫，旁邊放一枚 50 元硬幣比大小，店家比較好判斷能不能修。',
    ask: '前檔玻璃被石頭打到，附上破損照片（旁邊是 50 元硬幣比大小）。請問可以修補嗎？大概多少錢？',
  },
  tire: {
    title: '拍照給店家看',
    hint: '拍胎面上的洞或釘子，旁邊放一枚 50 元硬幣比大小；側面鼓包也拍一張。',
    ask: '輪胎被刺到，附上照片（旁邊是 50 元硬幣比大小）。請問可以補嗎？大概多少錢？現在過去要等多久？',
  },
};

/** 拍照（或選照片）→ 用 LINE 等傳給店家。照片只留在手機，不會上傳。 */
export function PhotoShare({ service, shopName }: { service: ServiceType; shopName?: string }) {
  const copy = service === 'tire' ? COPY.tire : COPY.glass;
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const native = isNativeApp();

  // 網頁的暫存網址用完要釋放
  useEffect(() => () => {
    if (photo?.file) URL.revokeObjectURL(photo.src);
  }, [photo]);

  const text = `您好，我在車主救星看到${shopName ? `「${shopName}」` : '貴店'}。${copy.ask}`;

  async function pick(source: 'camera' | 'gallery') {
    setError(null);
    setMessage(null);
    if (!native) {
      if (input.current) {
        input.current.toggleAttribute('capture', source === 'camera');
        input.current.click();
      }
      return;
    }
    try {
      const p = await pickNativePhoto(source);
      if (p) setPhoto(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : '照片沒有拍成功，請再試一次。');
    }
  }

  async function share() {
    if (!photo) return;
    setError(null);
    try {
      const r = await sharePhoto(photo, text);
      if (r === 'downloaded') setMessage('這個瀏覽器不能直接分享照片，已經下載，請在 LINE 裡選這張照片傳給店家。');
      else if (r === 'shared') setMessage('已開啟分享。傳出後，記得打電話確認店家有收到。');
    } catch (e) {
      setError(e instanceof Error ? e.message : '分享沒有成功。');
    }
  }

  return (
    <section className="card photo-share">
      <h2 className="card-title">📷 {copy.title}</h2>
      <p className="muted small">{copy.hint}</p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setPhoto(photoFromFile(f));
          e.target.value = '';
        }}
      />
      {photo ? (
        <>
          <img className="photo-share__img" src={photo.src} alt="要傳給店家的照片" />
          <div className="actions">
            <button className="btn btn--primary" onClick={share}>傳給店家</button>
            <button className="btn btn--ghost" onClick={() => pick('camera')}>重拍</button>
          </div>
        </>
      ) : (
        <div className="actions">
          <button className="btn btn--primary" onClick={() => pick('camera')}>拍照</button>
          <button className="btn btn--ghost" onClick={() => pick('gallery')}>從相簿選</button>
        </div>
      )}
      {message ? <p className="notice" role="status">{message}</p> : null}
      {error ? <p className="error" role="alert">{error}</p> : null}
      <p className="muted small">照片只存在你的手機，車主救星不會上傳或保存。</p>
    </section>
  );
}

// 由 public/icon.svg 的圖案產生 App 圖示與啟動畫面的原始圖（assets/*.png），
// 再用 `npx capacitor-assets generate --ios --android` 產生各尺寸。
// 也一併產生 Google Play 商店用的 512x512 圖示（store/google-play/icon-512.png）。
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const NAVY = '#0B2545';
const PIN = `
  <path d="M256 92c-70 0-126 55-126 124 0 92 126 204 126 204s126-112 126-204c0-69-56-124-126-124z" fill="#FF6B00"/>
  <path d="M206 214h100M256 164v100" stroke="#fff" stroke-width="34" stroke-linecap="round"/>`;
// 以 (256,256) 為中心縮放圖案
const pin = (scale) => `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${PIN}</g>`;
const svg = (body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${bg ? `<rect width="512" height="512" fill="${bg}"/>` : ''}${body}</svg>`;

const out = (name, s, size) => sharp(Buffer.from(s), { density: 72 * (size / 512) }).resize(size, size).png().toFile(`assets/${name}`);

mkdirSync('assets', { recursive: true });
await Promise.all([
  // iOS 與舊版 Android：滿版深藍底（系統會自己切圓角）
  out('icon-only.png', svg(pin(0.9), NAVY), 1024),
  // Android 自適應圖示：產生器會再內縮 16.7%，內縮後剛好是安全區，圖案可以放大一點
  out('icon-foreground.png', svg(pin(0.95)), 1024),
  out('icon-background.png', svg('', NAVY), 1024),
  // 啟動畫面：深藍底、中央小圖示
  out('splash.png', svg(pin(0.32), NAVY), 2732),
  out('splash-dark.png', svg(pin(0.32), NAVY), 2732),
]);
// Google Play 商店圖示：512x512、滿版（Google Play 會自己切圓角）
mkdirSync('store/google-play', { recursive: true });
await sharp(Buffer.from(svg(pin(0.9), NAVY)), { density: 72 }).resize(512, 512).png().toFile('store/google-play/icon-512.png');
console.log('assets/*.png、store/google-play/icon-512.png 已產生');

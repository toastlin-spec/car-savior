import { AlertIcon } from './Icons';

export function EmergencyCard() {
  return (
    <section className="card emergency" aria-labelledby="emergency-title">
      <h2 id="emergency-title"><AlertIcon /> 剛被打到？先做這 3 件事</h2>
      <ol>
        <li>用<strong>透明膠帶</strong>把破損處貼住，防止灰塵、水氣跑進去。</li>
        <li>先別洗車、別用雨刷刮、冷氣別對著前檔猛吹，避免裂痕擴大。</li>
        <li>越早修越好：小洞放久了可能變成長裂痕，就只能整片換。</li>
      </ol>
    </section>
  );
}

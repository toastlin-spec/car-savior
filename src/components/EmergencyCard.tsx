import type { ServiceType } from '../types';
import { AlertIcon } from './Icons';

const CONTENT: Record<ServiceType, { title: string; items: React.ReactNode[] }> = {
  glass: {
    title: '剛被打到？先做這 3 件事',
    items: [
      <>用<strong>透明膠帶</strong>把破損處貼住，防止灰塵、水氣跑進去。</>,
      <>先別洗車、別用雨刷刮、冷氣別對著前檔猛吹，避免裂痕擴大。</>,
      <>越早修越好：小洞放久了可能變成長裂痕，就只能整片換。</>,
    ],
  },
  tire: {
    title: '輪胎出狀況？先做這 3 件事',
    items: [
      <>打方向燈、<strong>雙黃燈</strong>，慢慢減速靠邊，不要急煞或猛打方向盤。</>,
      <>釘子還插在胎上就<strong>先別拔</strong>，拔了會漏得更快。</>,
      <>胎壓已經很低就別硬開（會壓壞胎壁變成只能換胎），改換備胎或叫救援；還能慢慢開就低速開到最近的店。</>,
    ],
  },
};

export function EmergencyCard({ service = 'glass' }: { service?: ServiceType }) {
  const c = CONTENT[service];
  return (
    <section className="card emergency" aria-labelledby={`emergency-${service}`}>
      <h2 id={`emergency-${service}`}><AlertIcon /> {c.title}</h2>
      <ol>
        {c.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ol>
    </section>
  );
}

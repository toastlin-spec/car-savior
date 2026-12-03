import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { ServiceType } from '../types';
import { SERVICES } from '../types';
import { AppHeader } from '../components/AppHeader';
import { EmergencyCard } from '../components/EmergencyCard';
import { CheckIcon } from '../components/Icons';
import { LocationPicker } from '../components/LocationPicker';
import { ServiceTabs } from '../components/ServiceTabs';
import { countPlaces, dataDateOf } from '../lib/shopRepository';

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const service: ServiceType = params.get('service') === 'tire' ? 'tire' : 'glass';
  // 補胎：先問「在高速公路上嗎？」；從高速公路頁回來（step=road）直接顯示找店
  const [onRoad, setOnRoad] = useState(params.get('step') === 'road');
  const info = SERVICES[service];

  const switchService = (s: ServiceType) => {
    setOnRoad(false);
    setParams(s === 'glass' ? {} : { service: s }, { replace: true });
  };

  return (
    <div className="page page--home">
      <AppHeader />
      <section className={`hero hero--${service}`}>
        <ServiceTabs value={service} onChange={switchService} />
        <h1>
          {info.heroTitle.split('\n').map((line, i) => (
            <span key={line}>{i > 0 ? <br /> : null}{line}</span>
          ))}
        </h1>
        <p className="hero__sub">{info.heroSub}</p>

        {service === 'tire' && !onRoad ? (
          <div className="where-now" role="group" aria-label="你現在在哪裡">
            <p className="where-now__q">你現在在哪裡？</p>
            <Link to="/tire/highway" className="btn btn--danger btn--big">
              🛣️ 我在高速公路上
              <span>先看安全步驟與救援電話</span>
            </Link>
            <button className="btn btn--cta btn--big" onClick={() => setOnRoad(true)}>
              🚗 一般道路／已安全停好
              <span>找附近補胎店與救援</span>
            </button>
          </div>
        ) : (
          <LocationPicker service={service} />
        )}
      </section>

      <main className="content">
        <Link to={`/check?service=${service}`} className="card link-card">
          <CheckIcon width={28} height={28} />
          <div>
            <strong>{service === 'tire' ? '這個洞能不能補？' : '不確定能不能修？'}</strong>
            <span className="muted">
              {service === 'tire' ? '回答 5 個問題，馬上知道要補胎還是換胎' : '回答 4 個問題，馬上知道要修補還是要換'}
            </span>
          </div>
          <span className="chev" aria-hidden="true">›</span>
        </Link>
        <EmergencyCard service={service} />
        <p className="safety">⚠️ 行車中請勿操作手機，請停妥車輛或由乘客操作。</p>
        <p className="footnote muted">
          收錄全台 {countPlaces(service)} 間{info.shortLabel}店家・資料查核日 {dataDateOf(service)}・價格與營業資訊以店家現場為準
        </p>
      </main>
    </div>
  );
}

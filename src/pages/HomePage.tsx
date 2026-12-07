import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { ServiceType } from '../types';
import { SERVICES } from '../types';
import { AppHeader } from '../components/AppHeader';
import { EmergencyCard } from '../components/EmergencyCard';
import { CheckIcon, PhoneIcon } from '../components/Icons';
import { MyInsurerQuick } from '../components/InsurerList';
import { LocationPicker } from '../components/LocationPicker';
import { ServiceTabs } from '../components/ServiceTabs';
import { getHighwayTow, getInsurers, rescueDataDate } from '../lib/rescue';
import { countPlaces, dataDateOf, getShops } from '../lib/shopRepository';

const WHERE_NOW = {
  tire: {
    highway: { to: '/tire/highway', label: '🛣️ 我在高速公路上', sub: '先看安全步驟與救援電話' },
    road: { label: '🚗 一般道路／已安全停好', sub: '找附近補胎店與救援' },
  },
  rescue: {
    highway: { to: '/rescue/highway', label: '🛣️ 我在國道上', sub: '安全步驟、保險救援、國道特約拖吊' },
    road: { label: '🚗 一般道路', sub: '找保險公司救援與附近到場救援' },
  },
} as const;

const parseService = (v: string | null): ServiceType => (v === 'tire' || v === 'rescue' ? v : 'glass');

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const service = parseService(params.get('service'));
  // 補胎、道路救援：先問「在高速公路上嗎？」；從高速公路頁回來（step=road）直接顯示找店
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

        {service !== 'glass' && !onRoad ? (
          <div className="where-now" role="group" aria-label="你現在在哪裡">
            <p className="where-now__q">你現在在哪裡？</p>
            <Link to={WHERE_NOW[service].highway.to} className="btn btn--danger btn--big">
              {WHERE_NOW[service].highway.label}
              <span>{WHERE_NOW[service].highway.sub}</span>
            </Link>
            <button className="btn btn--cta btn--big" onClick={() => setOnRoad(true)}>
              {WHERE_NOW[service].road.label}
              <span>{WHERE_NOW[service].road.sub}</span>
            </button>
          </div>
        ) : (
          <LocationPicker service={service} />
        )}
      </section>

      <main className="content">
        {service === 'rescue' ? (
          <>
            <MyInsurerQuick />
            <Link to="/rescue/insurers" className="card link-card">
              <PhoneIcon width={28} height={28} />
              <div>
                <strong>保險公司道路救援專線</strong>
                <span className="muted">{getInsurers().length} 家產險公司，不用定位直接撥，多數附免費拖吊</span>
              </div>
              <span className="chev" aria-hidden="true">›</span>
            </Link>
          </>
        ) : (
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
        )}
        <EmergencyCard service={service} />
        <p className="safety">⚠️ 行車中請勿操作手機，請停妥車輛或由乘客操作。</p>
        {service === 'rescue' ? (
          <p className="footnote muted">
            收錄 {getInsurers().length} 家產險公司救援專線、{getHighwayTow().length} 家國道特約拖吊、{getShops('rescue').length} 筆到場救援與原廠專線・資料整理日 {rescueDataDate}・免費條件以保單為準
          </p>
        ) : (
          <p className="footnote muted">
            收錄全台 {countPlaces(service)} 間{info.shortLabel}店家・資料查核日 {dataDateOf(service)}・價格與營業資訊以店家現場為準
          </p>
        )}
        <p className="footnote muted">
          <a className="link" href="./support.html">使用說明與聯絡</a>・<a className="link" href="./privacy.html">隱私權政策</a>
        </p>
      </main>
    </div>
  );
}

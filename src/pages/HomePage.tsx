import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ServiceType } from '../types';
import { AppHeader } from '../components/AppHeader';
import { EmergencyCard } from '../components/EmergencyCard';
import { CheckIcon } from '../components/Icons';
import { LocationPicker } from '../components/LocationPicker';
import { ServiceTabs } from '../components/ServiceTabs';
import { DATA_DATE, getShops } from '../lib/shopRepository';

export function HomePage() {
  const [service, setService] = useState<ServiceType>('glass');
  return (
    <div className="page page--home">
      <AppHeader />
      <section className="hero">
        <ServiceTabs value={service} onChange={setService} />
        <h1>前檔被石頭打到？<br />馬上找附近能修的店</h1>
        <p className="hero__sub">50 元硬幣大小內的破損通常能修補，約 NT$1,000 起，30 分鐘到 1 小時完成。</p>
        <LocationPicker service={service} />
      </section>

      <main className="content">
        <Link to="/check" className="card link-card">
          <CheckIcon width={28} height={28} />
          <div>
            <strong>不確定能不能修？</strong>
            <span className="muted">回答 4 個問題，馬上知道要修補還是要換</span>
          </div>
          <span className="chev" aria-hidden="true">›</span>
        </Link>
        <EmergencyCard />
        <p className="safety">⚠️ 行車中請勿操作手機，請停妥車輛或由乘客操作。</p>
        <p className="footnote muted">
          收錄全台 {getShops('glass').length} 間玻璃修補店家・資料查核日 {DATA_DATE}・價格與營業資訊以店家現場為準
        </p>
      </main>
    </div>
  );
}

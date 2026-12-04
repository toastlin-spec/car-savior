import { Link } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { HighwayTowList } from '../components/HighwayTowList';
import { PhoneIcon } from '../components/Icons';
import { InsurerList } from '../components/InsurerList';
import { RescueCard } from '../components/RescueCard';
import { getShops } from '../lib/shopRepository';

const COPY = {
  tire: {
    title: '高速公路上爆胎',
    lastStep: <>國道路肩非常危險，<strong>不建議自己換胎</strong>，等救援或拖吊。</>,
    cta: { to: '/?service=tire&step=road', label: '已經安全下交流道？找附近補胎店' },
  },
  rescue: {
    title: '國道上拋錨・事故',
    lastStep: <>國道路肩非常危險，<strong>不要在車旁或車後等待、修車</strong>，等救援或拖吊。</>,
    cta: { to: '/?service=rescue&step=road', label: '已經下交流道？找附近到場救援' },
  },
} as const;

/** 國道上爆胎、拋錨：先保命，再處理車 */
export function HighwayPage({ service }: { service: 'tire' | 'rescue' }) {
  const copy = COPY[service];
  const rescueRows = getShops('rescue');
  const oem = rescueRows.filter((s) => s.kind === 'oem');
  const nationwide = rescueRows.filter((s) => s.kind === 'rescue' && s.serviceArea?.includes('全台'));

  return (
    <div className="page page--highway">
      <AppHeader back title={copy.title} />
      <main className="content">
        <section className="card danger-card">
          <h1>先保命，再處理車</h1>
          <ol className="steps">
            <li><strong>打方向燈、雙黃燈</strong>，握穩方向盤慢慢減速，移到路肩，不要急煞。</li>
            <li>全車人員<strong>從右側下車，到護欄外</strong>等候，不要站在車後或路肩上。</li>
            <li>在車後 <strong>100 公尺</strong>擺放故障標誌（三角架）。</li>
            <li>看路邊的<strong>里程牌</strong>，記下國道幾號、南／北向、幾公里，撥電話通報。</li>
            <li>{copy.lastStep}</li>
          </ol>
          <div className="actions">
            <a className="btn btn--danger" href="tel:1968"><PhoneIcon /> 撥打 1968</a>
            <a className="btn btn--secondary" href="tel:110"><PhoneIcon /> 撥打 110</a>
          </div>
          <p className="muted small">1968：高速公路局服務專線；110：警察報案。</p>
        </section>

        <section>
          <h2 className="section-title">保險公司道路救援</h2>
          <p className="muted small section-sub">多數車險附贈免費拖吊（約 20–100 公里，依保單），通報後打這支最省錢。</p>
          <InsurerList highway />
        </section>

        <section>
          <h2 className="section-title">國道特約拖吊業者</h2>
          <p className="muted small section-sub">高速公路局公告的各路段特約業者。</p>
          <HighwayTowList />
        </section>

        <section>
          <h2 className="section-title">原廠道路救援</h2>
          <p className="muted small section-sub">多數是免費換備胎或拖吊，不會在路肩補胎。其他廠牌請查看保養手冊或車上的救援貼紙。</p>
          <ul className="shop-list">
            {oem.map((s) => <RescueCard key={s.id} shop={s} />)}
          </ul>
        </section>

        {nationwide.length ? (
          <section>
            <h2 className="section-title">全台道路救援</h2>
            <p className="muted small section-sub">民間道路救援業者，收費與服務內容請先問清楚。</p>
            <ul className="shop-list">
              {nationwide.map((s) => <RescueCard key={s.id} shop={s} />)}
            </ul>
          </section>
        ) : null}

        <Link to={copy.cta.to} className="btn btn--cta">{copy.cta.label}</Link>
      </main>
    </div>
  );
}

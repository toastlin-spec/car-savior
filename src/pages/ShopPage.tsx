import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { ServiceType } from '../types';
import { SERVICES } from '../types';
import { AppHeader } from '../components/AppHeader';
import { StarIcon } from '../components/Icons';
import { PhotoShare } from '../components/PhotoShare';
import { ShopActions } from '../components/ShopActions';
import { ShopTags, Warnings } from '../components/ShopTags';
import { StatusBadge } from '../components/StatusBadge';
import { distanceKm, formatDistance, statusOf } from '../lib/geo';
import { isNight } from '../lib/hours';
import { mapsSearchUrl, telHref } from '../lib/links';
import { parseSearch } from '../lib/searchParams';
import { getShop } from '../lib/shopRepository';

const TIPS: Record<ServiceType, { items: string[]; hint: string }> = {
  glass: {
    items: ['我的破損約 OO 大小，可以修嗎？大概多少錢？', '今天有營業嗎？需要預約嗎？下雨天有做嗎？', '修補後有保固嗎？'],
    hint: '先用 LINE 傳一張「破損特寫＋旁邊放一枚 50 元硬幣」的照片，店家比較好估價。',
  },
  tire: {
    items: [
      '補胎多少錢？是內補還是外補？',
      '如果不能補、要換胎：有哪些品牌？一條多少錢（含工資、動平衡）？',
      '現在可以直接過去嗎？大概要等多久？',
    ],
    hint: '報價清楚後再施工。對報價有疑慮，可以先做外補應急，白天再到別家做內補。',
  },
  rescue: {
    items: ['到場費多少？拖吊怎麼算（起跳價＋每公里）？', '大概多久可以到？', '可以刷卡或轉帳嗎？'],
    hint: '有車險的話先打保險公司救援專線，免費額度內通常不用另外付錢。',
  },
};

export function ShopPage() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const shop = getShop(id);
  const search = parseSearch(params);

  if (!shop) {
    return (
      <div className="page">
        <AppHeader back title="找不到店家" />
        <main className="content">
          <p>這間店家可能已下架。</p>
          <Link to="/" className="btn btn--secondary">回首頁</Link>
        </main>
      </div>
    );
  }

  const service: ServiceType = search?.service && shop.services.includes(search.service) ? search.service : shop.services[0];
  const now = new Date();
  const status = statusOf(shop, now);
  const dist =
    search && shop.lat != null && shop.lng != null ? distanceKm(search.origin, { lat: shop.lat, lng: shop.lng }) : null;
  const tips = TIPS[service];
  const tiers = SERVICES[service].priceTiers;

  return (
    <div className="page page--shop">
      <AppHeader back title="店家資訊" />
      <main className="content">
        <section className="card shop-detail">
          <h1>{shop.name}</h1>
          {shop.hours || shop.open24h !== 'no' ? <StatusBadge status={status} /> : null}
          <div className="shop-card__meta">
            <ShopTags shop={shop} service={service} />
            {dist != null ? <span className="distance">距離 {formatDistance(dist)}</span> : null}
          </div>
          <a className="shop-detail__reviews link" href={mapsSearchUrl(shop)} target="_blank" rel="noopener noreferrer">
            <StarIcon width={16} height={16} /> 在 Google 地圖看評分與評論
          </a>
          <Warnings shop={shop} />
          {service === 'tire' && isNight(now) ? (
            <p className="night-inline">🌙 夜間可能加價：先問清楚補胎價與換胎品牌價格，報價後再施工。</p>
          ) : null}
          <ShopActions shop={shop} size="lg" />
        </section>

        <section className="card">
          <dl className="info-list">
            <div>
              <dt>{service === 'tire' ? '補胎價格' : '修補價格'}</dt>
              <dd>{shop.priceText ?? '未公開，建議來電詢價'}</dd>
            </div>
            <div>
              <dt>電話</dt>
              <dd>{shop.phone ? <a href={telHref(shop.phone)}>{shop.phone}</a> : shop.phoneNote ?? '未公開'}</dd>
            </div>
            <div>
              <dt>地址</dt>
              <dd>{shop.county}{shop.address}</dd>
            </div>
            <div>
              <dt>營業時間</dt>
              <dd>
                {shop.hours ?? '未公開，建議先來電確認'}
                {shop.open24h === 'claimed' ? <div className="muted small">24 小時為店家自稱、尚未查證，出發前請先致電。</div> : null}
              </dd>
            </div>
            <div>
              <dt>{SERVICES[service].onsiteLabel}</dt>
              <dd>{shop.onsiteNote ?? (shop.onsite ? '是' : '未標示，請來電詢問')}</dd>
            </div>
            {shop.note ? (
              <div>
                <dt>備註</dt>
                <dd>{shop.note}</dd>
              </div>
            ) : null}
          </dl>
          <a className="link" href={mapsSearchUrl(shop)} target="_blank" rel="noopener noreferrer">
            在 Google 地圖看照片、評分與評論 ›
          </a>
        </section>

        <section className="card">
          <h2 className="card-title">行情參考</h2>
          <table className="price-table">
            <tbody>
              {tiers.map((t) => (
                <tr key={t.label}>
                  <th scope="row">{t.label}{t.note ? <span className="muted small">{t.note}</span> : null}</th>
                  <td>{t.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted small">全台行情，實際以店家報價為準。</p>
        </section>

        {service !== 'rescue' ? <PhotoShare service={service} shopName={shop.name} /> : null}

        <section className="card tips">
          <h2>打電話時可以問</h2>
          <ul>
            {tips.items.map((t) => <li key={t}>{t}</li>)}
          </ul>
          <p className="muted small">{tips.hint}</p>
        </section>

        <p className="footnote muted">
          資料查核日 {shop.dataDate}{shop.source ? `・來源：${shop.source}` : ''}
          {shop.coordSource === 'google' ? '・位置由 Google 地圖比對' : shop.coordSource === 'address' ? '・位置依地址推算' : ''}。最終以店家現場檢查為準。
        </p>
      </main>
    </div>
  );
}

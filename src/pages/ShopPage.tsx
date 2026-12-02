import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { RatingBadge } from '../components/RatingBadge';
import { ShopActions } from '../components/ShopActions';
import { distanceKm, formatDistance } from '../lib/geo';
import { mapsSearchUrl, telHref } from '../lib/links';
import { parseSearch } from '../lib/searchParams';
import { getShop } from '../lib/shopRepository';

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

  const dist =
    search && shop.lat != null && shop.lng != null ? distanceKm(search.origin, { lat: shop.lat, lng: shop.lng }) : null;

  return (
    <div className="page page--shop">
      <AppHeader back title="店家資訊" />
      <main className="content">
        <section className="card shop-detail">
          <h1>{shop.name}</h1>
          <div className="shop-card__meta">
            <RatingBadge shop={shop} long />
            {shop.brand !== '個體戶' ? <span className="tag">{shop.brand}</span> : <span className="tag">個人工作室</span>}
            {shop.onsite ? <span className="tag tag--ok">可到府</span> : null}
            {dist != null ? <span className="distance">距離 {formatDistance(dist)}</span> : null}
          </div>
          <ShopActions shop={shop} size="lg" />
        </section>

        <section className="card">
          <dl className="info-list">
            <div>
              <dt>修補價格</dt>
              <dd>
                {shop.priceText ?? '未公開，建議來電或傳照片詢價'}
                {shop.priceFrom == null ? <div className="muted small">行情參考：小破損約 NT$1,000–1,500</div> : null}
              </dd>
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
              <dd>{shop.hours ?? '未公開，建議先來電確認'}</dd>
            </div>
            <div>
              <dt>到府服務</dt>
              <dd>{shop.onsiteNote ?? (shop.onsite ? '可到府' : '未標示，請來電詢問')}</dd>
            </div>
            {shop.note ? (
              <div>
                <dt>備註</dt>
                <dd>{shop.note}</dd>
              </div>
            ) : null}
          </dl>
          <a className="link" href={mapsSearchUrl(shop)} target="_blank" rel="noopener noreferrer">
            在 Google 地圖看照片與評論 ›
          </a>
        </section>

        <section className="card tips">
          <h2>打電話時可以問</h2>
          <ul>
            <li>我的破損約 OO 大小，可以修嗎？大概多少錢？</li>
            <li>今天有營業嗎？需要預約嗎？下雨天有做嗎？</li>
            <li>修補後有保固嗎？</li>
          </ul>
          <p className="muted small">先用 LINE 傳一張「破損特寫＋旁邊放一枚 50 元硬幣」的照片，店家比較好估價。</p>
        </section>

        <p className="footnote muted">
          資料查核日 {shop.dataDate}{shop.source ? `・來源：${shop.source}` : ''}。修補後仍可能留有輕微痕跡，最終以店家現場檢查為準。
        </p>
      </main>
    </div>
  );
}

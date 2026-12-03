import type { Shop } from '../types';
import { ShopActions } from './ShopActions';
import { Warnings } from './ShopTags';

const KIND_LABEL = { rescue: '到場救援', oem: '原廠救援', hotline: '官方專線', shop: '店面' } as const;

/** 救援／原廠／專線：不是可以開過去的地點，只顯示服務範圍與撥號 */
export function RescueCard({ shop }: { shop: Shop }) {
  const area = shop.serviceArea?.includes('全台') ? '全台' : shop.serviceArea?.join('、');
  return (
    <li className={`card rescue-card rescue-card--${shop.kind}`}>
      <div className="shop-card__top">
        <h3 className="shop-card__name">{shop.name}</h3>
        <span className={`tag tag--kind-${shop.kind}`}>{KIND_LABEL[shop.kind]}</span>
      </div>
      <div className="shop-card__meta">
        {shop.open24h === 'verified' ? <span className="tag tag--ok">24 小時</span> : null}
        {shop.open24h === 'claimed' ? <span className="tag tag--warn">24h・自稱，先致電</span> : null}
        {area ? <span className="muted small">服務範圍：{area}</span> : null}
      </div>
      {shop.note ? <p className="rescue-card__note">{shop.note}</p> : null}
      <Warnings shop={shop} />
      <ShopActions shop={shop} />
    </li>
  );
}

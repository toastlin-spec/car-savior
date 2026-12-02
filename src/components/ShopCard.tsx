import { forwardRef } from 'react';
import type { Shop } from '../types';
import { formatDistance } from '../lib/geo';
import { RatingBadge } from './RatingBadge';
import { ShopActions } from './ShopActions';

interface Props {
  shop: Shop;
  distanceKm?: number;
  index?: number;
  active?: boolean;
  onOpen: () => void;
  onFocus?: () => void;
}

export const ShopCard = forwardRef<HTMLLIElement, Props>(function ShopCard(
  { shop, distanceKm, index, active, onOpen, onFocus },
  ref,
) {
  return (
    <li ref={ref} className={`card shop-card${active ? ' shop-card--active' : ''}`} onMouseEnter={onFocus}>
      <button className="shop-card__main" onClick={onOpen} aria-label={`查看 ${shop.name} 詳細資料`}>
        <div className="shop-card__top">
          {index != null ? <span className="pin-no" aria-hidden="true">{index + 1}</span> : null}
          <h3 className="shop-card__name">{shop.name}</h3>
          {distanceKm != null ? <span className="distance">{formatDistance(distanceKm)}</span> : null}
        </div>
        <div className="shop-card__meta">
          <RatingBadge shop={shop} />
          {shop.brand !== '個體戶' ? <span className="tag">{shop.brand}</span> : null}
          {shop.onsite ? <span className="tag tag--ok">可到府</span> : null}
        </div>
        <p className="shop-card__price">
          {shop.priceFrom != null ? (
            <>
              <strong>NT${shop.priceFrom.toLocaleString()} 起</strong>
              <span className="muted">・現場評估</span>
            </>
          ) : (
            <span className="muted">價格未公開・可來電詢價</span>
          )}
        </p>
        <p className="shop-card__addr muted">{shop.county}{shop.address}</p>
      </button>
      <ShopActions shop={shop} />
    </li>
  );
});

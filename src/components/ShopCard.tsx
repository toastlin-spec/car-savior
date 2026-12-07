import { forwardRef } from 'react';
import type { ServiceType, Shop } from '../types';
import { SERVICES } from '../types';
import type { OpenStatus } from '../lib/hours';
import { formatDistance } from '../lib/geo';
import { mapsLocationUrl } from '../lib/links';
import { MapIcon } from './Icons';
import { RatingBadge } from './RatingBadge';
import { ShopActions } from './ShopActions';
import { ShopTags, Warnings } from './ShopTags';
import { StatusBadge } from './StatusBadge';

interface Props {
  shop: Shop;
  service: ServiceType;
  distanceKm?: number;
  status?: OpenStatus;
  beyondRadius?: boolean;
  index?: number;
  active?: boolean;
  onOpen: () => void;
  onFocus?: () => void;
}

export function PriceLine({ shop, service }: { shop: Shop; service: ServiceType }) {
  if (shop.priceFrom != null) {
    return (
      <>
        <strong>NT${shop.priceFrom.toLocaleString()} 起</strong>
        <span className="muted">・現場評估</span>
      </>
    );
  }
  if (shop.priceText && service === 'tire') return <strong>{shop.priceText}</strong>;
  return <span className="muted">{SERVICES[service].defaultPrice}</span>;
}

export const ShopCard = forwardRef<HTMLLIElement, Props>(function ShopCard(
  { shop, service, distanceKm, status, beyondRadius, index, active, onOpen, onFocus },
  ref,
) {
  const mapUrl = mapsLocationUrl(shop);
  return (
    <li
      ref={ref}
      className={`card shop-card${active ? ' shop-card--active' : ''}${status?.state === 'closed' ? ' shop-card--closed' : ''}`}
      onMouseEnter={onFocus}
    >
      <button className="shop-card__main" onClick={onOpen} aria-label={`查看 ${shop.name} 詳細資料`}>
        <div className="shop-card__top">
          {index != null ? <span className="pin-no" aria-hidden="true">{index + 1}</span> : null}
          <h3 className="shop-card__name">{shop.name}</h3>
          {distanceKm != null ? <span className="distance">{formatDistance(distanceKm)}</span> : null}
        </div>
        {status ? <StatusBadge status={status} hideUnknown={service === 'glass'} /> : null}
        <div className="shop-card__meta">
          <RatingBadge shop={shop} />
          <ShopTags shop={shop} service={service} beyondRadius={beyondRadius} />
        </div>
        <p className="shop-card__price"><PriceLine shop={shop} service={service} /></p>
        <p className="shop-card__addr muted">{shop.county}{shop.address}</p>
      </button>
      {mapUrl ? (
        <a className="shop-card__map link" href={mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`在 Google 地圖上看 ${shop.name} 的位置`}>
          <MapIcon width={16} height={16} /> 在地圖上看
        </a>
      ) : null}
      <Warnings shop={shop} />
      <ShopActions shop={shop} />
    </li>
  );
});

import type { Shop } from '../types';
import { StarIcon } from './Icons';

export function RatingBadge({ shop, long }: { shop: Shop; long?: boolean }) {
  if (shop.rating == null) return <span className="rating rating--none">尚無評分</span>;
  const small = shop.reviewCount != null && shop.reviewCount < 5;
  return (
    <span className="rating" title={`${shop.ratingSource ?? ''}評分`}>
      <StarIcon className="rating__star" />
      <strong>{shop.rating.toFixed(1)}</strong>
      {shop.reviewCount != null ? <span className="muted">（{shop.reviewCount}）</span> : null}
      {shop.ratingSource && shop.ratingSource !== 'Google' ? <span className="tag tag--soft">{shop.ratingSource}</span> : null}
      {long && shop.ratingSource === 'Google' ? <span className="muted"> Google</span> : null}
      {small ? <span className="tag tag--warn">樣本少</span> : null}
    </span>
  );
}

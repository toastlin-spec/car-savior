import type { Shop } from '../types';
import { directionsUrl, telHref } from '../lib/links';
import { NavIcon, PhoneIcon } from './Icons';

/** 撥號＋導航兩顆主要按鈕；救援／專線只有撥號 */
export function ShopActions({ shop, size = 'md' }: { shop: Shop; size?: 'md' | 'lg' }) {
  const callOnly = shop.kind !== 'shop';
  const nav = callOnly ? null : directionsUrl(shop);
  const call = shop.phone ? (
    <a className="btn btn--primary" href={telHref(shop.phone)} onClick={(e) => e.stopPropagation()}>
      <PhoneIcon /> {callOnly ? `撥打 ${shop.phone}` : '撥號'}
    </a>
  ) : (
    <span className="btn btn--disabled" aria-disabled="true">
      <PhoneIcon /> {shop.phoneNote ?? '電話未公開'}
    </span>
  );
  if (callOnly) return <div className={`actions actions--single actions--${size}`}>{call}</div>;
  return (
    <div className={`actions actions--${size}`}>
      {call}
      {nav ? (
        <a className="btn btn--secondary" href={nav} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
          <NavIcon /> 導航
        </a>
      ) : (
        <span className="btn btn--disabled" aria-disabled="true">
          <NavIcon /> 無地址
        </span>
      )}
    </div>
  );
}

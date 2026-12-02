import type { Shop } from '../types';
import { directionsUrl, telHref } from '../lib/links';
import { NavIcon, PhoneIcon } from './Icons';

/** 撥號＋導航兩顆主要按鈕 */
export function ShopActions({ shop, size = 'md' }: { shop: Shop; size?: 'md' | 'lg' }) {
  const nav = directionsUrl(shop);
  return (
    <div className={`actions actions--${size}`}>
      {shop.phone ? (
        <a className="btn btn--primary" href={telHref(shop.phone)} onClick={(e) => e.stopPropagation()}>
          <PhoneIcon /> 撥號
        </a>
      ) : (
        <span className="btn btn--disabled" aria-disabled="true">
          <PhoneIcon /> {shop.phoneNote ?? '電話未公開'}
        </span>
      )}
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

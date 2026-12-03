import type { ServiceType, Shop } from '../types';
import { SERVICES } from '../types';

/** 店家標籤：連鎖品牌、24 小時、可到府／外出補胎、須會員 */
export function ShopTags({ shop, service, beyondRadius }: { shop: Shop; service: ServiceType; beyondRadius?: boolean }) {
  return (
    <>
      {shop.brand !== '個體戶' ? <span className="tag">{shop.brand}</span> : null}
      {shop.open24h === 'verified' ? <span className="tag tag--ok">24 小時</span> : null}
      {shop.open24h === 'claimed' ? <span className="tag tag--warn">24h・店家自稱，先致電</span> : null}
      {shop.onsite ? <span className="tag tag--ok">{SERVICES[service].onsiteLabel}</span> : null}
      {shop.memberOnly ? <span className="tag">須會員</span> : null}
      {beyondRadius ? <span className="tag tag--night">夜間放寬・較遠</span> : null}
    </>
  );
}

export function Warnings({ shop }: { shop: Shop }) {
  if (!shop.warnings.length) return null;
  return (
    <div className="warn-box" role="note">
      {shop.warnings.map((w) => (
        <p key={w}>⚠️ {w}</p>
      ))}
    </div>
  );
}

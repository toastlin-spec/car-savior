import type { FilterKey, Filters, ServiceType } from '../types';
import { SERVICES } from '../types';
import { HIGH_RATING } from '../lib/geo';

interface Props {
  service: ServiceType;
  radiusKm: 5 | 10;
  filters: Filters;
  onRadius: (r: 5 | 10) => void;
  onFilters: (f: Filters) => void;
}

export function FilterBar({ service, radiusKm, filters, onRadius, onFilters }: Props) {
  const LABELS: Record<FilterKey, string> = {
    onsite: SERVICES[service].onsiteLabel,
    hasPrice: '有公開價',
    highRating: `${HIGH_RATING} 星以上`,
    openNow: '營業中',
    open24h: '24 小時',
  };
  return (
    <div className="filter-bar">
      <div className="segmented" role="group" aria-label="搜尋半徑">
        {([5, 10] as const).map((r) => (
          <button key={r} className={radiusKm === r ? 'on' : ''} aria-pressed={radiusKm === r} onClick={() => onRadius(r)}>
            {r} 公里
          </button>
        ))}
      </div>
      <div className="chips">
        {SERVICES[service].filters.map((key) => (
          <button
            key={key}
            className={`chip${filters[key] ? ' chip--on' : ''}`}
            aria-pressed={filters[key]}
            onClick={() => onFilters({ ...filters, [key]: !filters[key] })}
          >
            {LABELS[key]}
          </button>
        ))}
      </div>
    </div>
  );
}

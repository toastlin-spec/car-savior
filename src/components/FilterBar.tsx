import type { Filters } from '../types';
import { HIGH_RATING } from '../lib/geo';

interface Props {
  radiusKm: 5 | 10;
  filters: Filters;
  onRadius: (r: 5 | 10) => void;
  onFilters: (f: Filters) => void;
}

export function FilterBar({ radiusKm, filters, onRadius, onFilters }: Props) {
  const chip = (key: keyof Filters, label: string) => (
    <button
      className={`chip${filters[key] ? ' chip--on' : ''}`}
      aria-pressed={filters[key]}
      onClick={() => onFilters({ ...filters, [key]: !filters[key] })}
    >
      {label}
    </button>
  );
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
        {chip('onsite', '可到府')}
        {chip('hasPrice', '有公開價')}
        {chip('highRating', `${HIGH_RATING} 星以上`)}
      </div>
    </div>
  );
}

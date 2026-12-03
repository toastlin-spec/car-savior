import type { FilterKey, Filters, Origin, ServiceType } from '../types';
import { SERVICES } from '../types';

export interface SearchState {
  origin: Origin;
  radiusKm: 5 | 10;
  service: ServiceType;
  filters: Filters;
}

export const DEFAULT_FILTERS: Filters = { onsite: false, hasPrice: false, highRating: false, openNow: false, open24h: false };
const FILTER_CODES: Record<FilterKey, string> = { onsite: 'onsite', hasPrice: 'price', highRating: 'rating', openNow: 'open', open24h: '24h' };

export function resultsPath(s: SearchState, tab?: string): string {
  const p = new URLSearchParams({
    lat: s.origin.lat.toFixed(6),
    lng: s.origin.lng.toFixed(6),
    label: s.origin.label,
    r: String(s.radiusKm),
    service: s.service,
  });
  const f = (Object.keys(FILTER_CODES) as FilterKey[]).filter((k) => s.filters[k]).map((k) => FILTER_CODES[k]);
  if (f.length) p.set('f', f.join(','));
  if (tab) p.set('tab', tab);
  return `/results?${p}`;
}

export function parseSearch(params: URLSearchParams): SearchState | null {
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  if (!params.get('lat') || !params.get('lng') || Number.isNaN(lat) || Number.isNaN(lng)) return null;
  const service = params.get('service') as ServiceType;
  const f = (params.get('f') ?? '').split(',');
  const filters = { ...DEFAULT_FILTERS };
  for (const k of Object.keys(FILTER_CODES) as FilterKey[]) filters[k] = f.includes(FILTER_CODES[k]);
  return {
    origin: { lat, lng, label: params.get('label') || '你的位置' },
    radiusKm: params.get('r') === '5' ? 5 : 10,
    service: service in SERVICES ? service : 'glass',
    filters,
  };
}

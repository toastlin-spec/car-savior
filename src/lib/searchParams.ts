import type { Filters, Origin, ServiceType } from '../types';
import { SERVICES } from '../types';

export interface SearchState {
  origin: Origin;
  radiusKm: 5 | 10;
  service: ServiceType;
  filters: Filters;
}

export const DEFAULT_FILTERS: Filters = { onsite: false, hasPrice: false, highRating: false };

export function resultsPath(s: SearchState): string {
  const p = new URLSearchParams({
    lat: s.origin.lat.toFixed(6),
    lng: s.origin.lng.toFixed(6),
    label: s.origin.label,
    r: String(s.radiusKm),
    service: s.service,
  });
  const f = [s.filters.onsite && 'onsite', s.filters.hasPrice && 'price', s.filters.highRating && 'rating'].filter(Boolean);
  if (f.length) p.set('f', f.join(','));
  return `/results?${p}`;
}

export function parseSearch(params: URLSearchParams): SearchState | null {
  const lat = Number(params.get('lat'));
  const lng = Number(params.get('lng'));
  if (!params.get('lat') || !params.get('lng') || Number.isNaN(lat) || Number.isNaN(lng)) return null;
  const service = params.get('service') as ServiceType;
  const f = (params.get('f') ?? '').split(',');
  return {
    origin: { lat, lng, label: params.get('label') || '你的位置' },
    radiusKm: params.get('r') === '5' ? 5 : 10,
    service: service in SERVICES ? service : 'glass',
    filters: { onsite: f.includes('onsite'), hasPrice: f.includes('price'), highRating: f.includes('rating') },
  };
}

import { useEffect } from 'react';
import { AdvancedMarker, Circle, ColorScheme, Map, useMap } from '@vis.gl/react-google-maps';
import type { LatLng } from '../types';
import type { ShopResult } from '../lib/geo';
import { GOOGLE_MAPS_MAP_ID } from '../lib/config';

interface Props {
  origin: LatLng;
  radiusKm: number;
  results: ShopResult[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

/** 搜尋範圍改變時，把地圖縮放到剛好看得到整個半徑圓 */
function FitRadius({ origin, radiusKm }: { origin: LatLng; radiusKm: number }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const dLat = radiusKm / 111;
    const dLng = radiusKm / (111 * Math.cos((origin.lat * Math.PI) / 180));
    map.fitBounds(
      { north: origin.lat + dLat, south: origin.lat - dLat, east: origin.lng + dLng, west: origin.lng - dLng },
      16,
    );
  }, [map, origin.lat, origin.lng, radiusKm]);
  return null;
}

export function ResultsMap({ origin, radiusKm, results, activeId, onSelect }: Props) {
  return (
    <div className="map-box">
      <Map
        mapId={GOOGLE_MAPS_MAP_ID}
        defaultCenter={origin}
        defaultZoom={12}
        gestureHandling="greedy"
        disableDefaultUI
        zoomControl
        colorScheme={ColorScheme.FOLLOW_SYSTEM}
        clickableIcons={false}
      >
        <FitRadius origin={origin} radiusKm={radiusKm} />
        <Circle
          center={origin}
          radius={radiusKm * 1000}
          strokeColor="#FF6B00"
          strokeOpacity={0.9}
          strokeWeight={2}
          fillColor="#FF6B00"
          fillOpacity={0.06}
          clickable={false}
        />
        <AdvancedMarker position={origin} title="搜尋位置" zIndex={1000}>
          <div className="me-dot" />
        </AdvancedMarker>
        {results.map((r, i) => (
          <AdvancedMarker
            key={r.shop.id}
            position={{ lat: r.shop.lat!, lng: r.shop.lng! }}
            title={r.shop.name}
            zIndex={r.shop.id === activeId ? 999 : results.length - i}
            onClick={() => onSelect(r.shop.id)}
          >
            <div className={`map-pin${r.shop.id === activeId ? ' map-pin--active' : ''}${r.status.state === 'closed' ? ' map-pin--closed' : ''}`}>
              <span>{i + 1}</span>
            </div>
          </AdvancedMarker>
        ))}
      </Map>
    </div>
  );
}

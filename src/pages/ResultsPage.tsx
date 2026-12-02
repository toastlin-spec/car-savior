import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { Filters } from '../types';
import { SERVICES } from '../types';
import { AppHeader } from '../components/AppHeader';
import { FilterBar } from '../components/FilterBar';
import { MapIcon } from '../components/Icons';
import { ResultsMap } from '../components/ResultsMap';
import { ShopCard } from '../components/ShopCard';
import { hasMapsKey } from '../lib/config';
import { PAGE_SIZE, searchShops } from '../lib/geo';
import { DEFAULT_FILTERS, parseSearch, resultsPath } from '../lib/searchParams';
import { DATA_DATE, getShops } from '../lib/shopRepository';

export function ResultsPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const state = parseSearch(params);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const cardRefs = useRef(new Map<string, HTMLLIElement>());

  const searchKey = params.toString();
  // 搜尋條件全在網址上，網址沒變就不重算
  const result = useMemo(() => (state ? searchShops(getShops(), state.origin, state) : null), [searchKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setLimit(PAGE_SIZE), [searchKey]);

  if (!state || !result) return <Navigate to="/" replace />;

  const update = (patch: { radiusKm?: 5 | 10; filters?: Filters }) =>
    navigate(resultsPath({ ...state, ...patch }), { replace: true });

  const selectFromMap = (id: string) => {
    setActiveId(id);
    const idx = result.results.findIndex((r) => r.shop.id === id);
    if (idx >= limit) setLimit(idx + 1);
    requestAnimationFrame(() => cardRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };

  const shown = result.results.slice(0, limit);
  const effectiveRadius = result.expandedToKm ?? state.radiusKm;
  const openShop = (id: string) => navigate(`/shop/${id}?${params}`);
  const anyFilter = state.filters.onsite || state.filters.hasPrice || state.filters.highRating;

  return (
    <div className="page page--results">
      <AppHeader back title={`附近的${SERVICES[state.service].shortLabel}店家`} />
      <div className="results-layout">
        <aside className="results-panel">
          <div className="where">
            <span>📍 <strong>{state.origin.label}</strong> 附近</span>
            <Link to="/" className="link">更換位置</Link>
          </div>
          <FilterBar
            radiusKm={state.radiusKm}
            filters={state.filters}
            onRadius={(r) => update({ radiusKm: r })}
            onFilters={(f) => update({ filters: f })}
          />

          {result.expandedToKm ? (
            <p className="notice">{state.radiusKm} 公里內沒有店家，已為你放寬到 {result.expandedToKm} 公里。</p>
          ) : null}

          {!hasMapsKey ? (
            <div className="map-placeholder">
              <MapIcon /> 設定 Google Maps API 金鑰後，這裡會顯示地圖。目前可用清單＋「導航」按鈕開啟 Google 地圖。
            </div>
          ) : null}

          <p className="count" aria-live="polite">
            {effectiveRadius} 公里內共 <strong>{result.results.length}</strong> 間
          </p>

          {result.results.length === 0 ? (
            <div className="card empty">
              <p>
                {effectiveRadius} 公里內沒有{anyFilter ? '符合篩選條件的' : ''}店家。
              </p>
              {anyFilter ? (
                <button className="btn btn--secondary" onClick={() => update({ filters: DEFAULT_FILTERS })}>
                  取消篩選再找一次
                </button>
              ) : null}
            </div>
          ) : (
            <ol className="shop-list">
              {shown.map((r, i) => (
                <ShopCard
                  key={r.shop.id}
                  ref={(el) => {
                    if (el) cardRefs.current.set(r.shop.id, el);
                    else cardRefs.current.delete(r.shop.id);
                  }}
                  shop={r.shop}
                  distanceKm={r.distanceKm}
                  index={i}
                  active={activeId === r.shop.id}
                  onOpen={() => openShop(r.shop.id)}
                  onFocus={() => setActiveId(r.shop.id)}
                />
              ))}
            </ol>
          )}
          {result.results.length > limit ? (
            <button className="btn btn--ghost more" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
              查看更多（還有 {result.results.length - limit} 間）
            </button>
          ) : null}

          {result.unlocated.length > 0 ? (
            <section className="unlocated">
              <h2>{result.nearestCounty}其他店家</h2>
              <p className="muted small">以下店家尚未定位，無法計算距離，請先來電確認位置。</p>
              <ul className="shop-list">
                {result.unlocated.map((s) => (
                  <ShopCard key={s.id} shop={s} onOpen={() => openShop(s.id)} />
                ))}
              </ul>
            </section>
          ) : null}

          <p className="footnote muted">
            評分來自 Google 等公開資料（查核日 {DATA_DATE}），價格為起價，實際以店家現場評估為準。
          </p>
        </aside>

        {hasMapsKey ? (
          <div className="results-map">
            <ResultsMap
              origin={state.origin}
              radiusKm={effectiveRadius}
              results={shown}
              activeId={activeId}
              onSelect={selectFromMap}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

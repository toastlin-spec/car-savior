import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { Filters } from '../types';
import { SERVICES } from '../types';
import { AppHeader } from '../components/AppHeader';
import { FilterBar } from '../components/FilterBar';
import { MapIcon, PhoneIcon } from '../components/Icons';
import { InsurerList } from '../components/InsurerList';
import { RescueCard } from '../components/RescueCard';
import { ResultsMap } from '../components/ResultsMap';
import { ShopCard } from '../components/ShopCard';
import { hasMapsKey } from '../lib/config';
import type { ShopResult } from '../lib/geo';
import { NIGHT_24H_RADIUS_KM, PAGE_SIZE, searchShops } from '../lib/geo';
import { DEFAULT_FILTERS, parseSearch, resultsPath } from '../lib/searchParams';
import { getInsurers, rescueDataDate } from '../lib/rescue';
import { dataDateOf, getShops } from '../lib/shopRepository';

type Tab = 'shops' | 'insurance' | 'rescue' | 'oem';
const TABS: Record<'tire' | 'rescue', Tab[]> = { tire: ['shops', 'rescue', 'oem'], rescue: ['insurance', 'rescue', 'oem'] };

export function ResultsPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const state = parseSearch(params);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [showClosed, setShowClosed] = useState(false);
  const cardRefs = useRef(new Map<string, HTMLLIElement>());

  const searchKey = params.toString();
  // 搜尋條件全在網址上，網址沒變就不重算
  const result = useMemo(() => (state ? searchShops(getShops(), state.origin, state) : null), [searchKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setLimit(PAGE_SIZE), [searchKey]);

  if (!state || !result) return <Navigate to="/" replace />;

  const isTire = state.service === 'tire';
  const isRescue = state.service === 'rescue';
  const tabbed = isTire || isRescue;
  const update = (patch: { radiusKm?: 5 | 10; filters?: Filters }, tab?: Tab) =>
    navigate(resultsPath({ ...state, ...patch }, tab ?? (params.get('tab') as Tab | null) ?? undefined), { replace: true });

  // 營業中＋時間未知 在上面；已打烊收合
  const notClosed = result.results.filter((r) => r.status.state !== 'closed');
  const closed = result.results.filter((r) => r.status.state === 'closed');
  const openCount = result.results.filter((r) => r.status.state === 'open' || r.status.state === 'closing').length;
  const mainList = isTire ? notClosed : result.results;
  const shown = mainList.slice(0, limit);
  const mapResults: ShopResult[] = isTire ? [...shown, ...(showClosed ? closed : [])] : shown;

  // 夜間沒有營業中的店面時，預設先看到場救援
  const defaultTab: Tab = isRescue ? 'insurance' : isTire && result.night && openCount === 0 && result.rescue.length ? 'rescue' : 'shops';
  const tabKeys = isTire ? TABS.tire : isRescue ? TABS.rescue : (['shops'] as Tab[]);
  const asked = params.get('tab') as Tab | null;
  const tab: Tab = asked && tabKeys.includes(asked) ? asked : defaultTab;
  const TAB_INFO: Record<Tab, { label: string; count: number }> = {
    shops: { label: '店面', count: result.results.length + result.unlocated.length },
    insurance: { label: '保險公司', count: getInsurers().length },
    rescue: { label: '到場救援', count: result.rescue.length },
    oem: { label: '救援專線', count: result.oem.length + result.hotline.length },
  };
  const tabs = tabKeys.map((key) => ({ key, ...TAB_INFO[key] }));
  if (isTire && result.night) tabs.unshift(tabs.splice(1, 1)[0]); // 補胎夜間把「到場救援」排到第一個

  const selectFromMap = (id: string) => {
    setActiveId(id);
    const inClosed = closed.some((r) => r.shop.id === id);
    if (inClosed) setShowClosed(true);
    const idx = mainList.findIndex((r) => r.shop.id === id);
    if (idx >= limit) setLimit(idx + 1);
    requestAnimationFrame(() => cardRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };

  const effectiveRadius = result.expandedToKm ?? state.radiusKm;
  const openShop = (id: string) => navigate(`/shop/${id}?${params}`);
  const anyFilter = Object.values(state.filters).some(Boolean);
  const card = (r: ShopResult, i?: number) => (
    <ShopCard
      key={r.shop.id}
      ref={(el) => {
        if (el) cardRefs.current.set(r.shop.id, el);
        else cardRefs.current.delete(r.shop.id);
      }}
      shop={r.shop}
      service={state.service}
      distanceKm={r.distanceKm}
      status={r.status}
      beyondRadius={r.beyondRadius}
      index={i}
      active={activeId === r.shop.id}
      onOpen={() => openShop(r.shop.id)}
      onFocus={() => setActiveId(r.shop.id)}
    />
  );

  return (
    <div className="page page--results">
      <AppHeader back title={isRescue ? '附近的道路救援' : `附近的${SERVICES[state.service].shortLabel}${isTire ? '與救援' : '店家'}`} />
      <div className="results-layout">
        <aside className="results-panel">
          <div className="where">
            <span>📍 <strong>{state.origin.label}</strong> 附近{result.nearestCounty ? <span className="muted">（{result.nearestCounty}）</span> : null}</span>
            <Link to={tabbed ? `/?service=${state.service}&step=road` : '/'} className="link">更換位置</Link>
          </div>

          {isTire && result.night ? (
            <div className="night-banner" role="note">
              <strong>🌙 夜間（22:00–06:00）補胎可能加價</strong>
              <span>施工前先問清楚<strong>補胎價</strong>，以及如果要換胎的<strong>品牌與價格</strong>，報價後再施工。</span>
            </div>
          ) : null}

          {tabbed ? (
            <div className="tabs" role="tablist" aria-label="結果分類">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  className={`tab${tab === t.key ? ' tab--on' : ''}`}
                  onClick={() => update({}, t.key)}
                >
                  {t.label} <span className="tab__count">{t.count}</span>
                </button>
              ))}
            </div>
          ) : null}

          {tab === 'shops' ? (
            <>
              <FilterBar
                service={state.service}
                radiusKm={state.radiusKm}
                filters={state.filters}
                onRadius={(r) => update({ radiusKm: r })}
                onFilters={(f) => update({ filters: f })}
              />
              {result.expandedToKm ? (
                <p className="notice">{state.radiusKm} 公里內沒有店家，已為你放寬到 {result.expandedToKm} 公里。</p>
              ) : null}
              {isTire && result.night ? (
                <p className="muted small">夜間會一併列出 {NIGHT_24H_RADIUS_KM} 公里內的 24 小時店面。</p>
              ) : null}
              {!hasMapsKey ? (
                <div className="map-placeholder">
                  <MapIcon /> 設定 Google Maps API 金鑰後，這裡會顯示地圖。目前可以點店家的「在地圖上看」開啟 Google 地圖。
                </div>
              ) : null}

              <p className="count" aria-live="polite">
                {effectiveRadius} 公里內共 <strong>{result.results.length}</strong> 間
                {isTire ? <>，營業中 <strong>{openCount}</strong> 間</> : null}
              </p>

              {result.results.length === 0 ? (
                <div className="card empty">
                  <p>{effectiveRadius} 公里內沒有{anyFilter ? '符合篩選條件的' : ''}店家。</p>
                  {anyFilter ? (
                    <button className="btn btn--secondary" onClick={() => update({ filters: DEFAULT_FILTERS })}>取消篩選再找一次</button>
                  ) : null}
                  {isTire ? <button className="btn btn--ghost" onClick={() => update({}, 'rescue')}>看到場救援</button> : null}
                </div>
              ) : (
                <ol className="shop-list">{shown.map((r, i) => card(r, i))}</ol>
              )}
              {mainList.length > limit ? (
                <button className="btn btn--ghost more" onClick={() => setLimit((l) => l + PAGE_SIZE)}>
                  查看更多（還有 {mainList.length - limit} 間）
                </button>
              ) : null}

              {isTire && closed.length ? (
                <section className="closed-group">
                  <button className="btn btn--ghost more" aria-expanded={showClosed} onClick={() => setShowClosed((v) => !v)}>
                    目前已打烊 {closed.length} 間 {showClosed ? '▴' : '▾'}
                  </button>
                  {showClosed ? <ol className="shop-list">{closed.map((r) => card(r, mapResults.indexOf(r)))}</ol> : null}
                </section>
              ) : null}

              {result.unlocated.length > 0 ? (
                <section className="unlocated">
                  <h2>{result.nearestCounty}其他店家</h2>
                  <p className="muted small">以下店家尚未定位，無法計算距離，請先來電確認位置。</p>
                  <ul className="shop-list">
                    {result.unlocated.map((s) => (
                      <ShopCard key={s.id} shop={s} service={state.service} onOpen={() => openShop(s.id)} />
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          ) : null}

          {tab === 'insurance' ? (
            <section className="rescue-tab">
              <InsurerList />
            </section>
          ) : null}

          {tab === 'rescue' ? (
            <section className="rescue-tab">
              <p className="info-box">
                {isRescue ? (
                  <>到場救援是民間業者派人過來<strong>接電、送油、換備胎或拖吊</strong>，費用自付。有車險的話先打保險公司救援專線，通常比較省。</>
                ) : (
                  <>到場救援是派人過來<strong>換備胎、打氣或拖吊</strong>，多半不是現場內補。到了之後先問清楚收費再施工。</>
                )}
              </p>
              {result.rescue.length ? (
                <ul className="shop-list">{result.rescue.map((s) => <RescueCard key={s.id} shop={s} />)}</ul>
              ) : (
                <div className="card empty">
                  <p>{result.nearestCounty ?? '你所在的縣市'}目前沒有收錄在地的到場救援。</p>
                  {isRescue ? (
                    <button className="btn btn--secondary" onClick={() => update({}, 'insurance')}>先看保險公司救援專線</button>
                  ) : (
                    <button className="btn btn--secondary" onClick={() => update({}, 'oem')}>看原廠救援與專線</button>
                  )}
                </div>
              )}
            </section>
          ) : null}

          {tab === 'oem' ? (
            <section className="rescue-tab">
              <div className="card">
                <p><strong>在高速公路上？</strong>先到護欄外，再撥 1968 或 110。</p>
                <div className="actions">
                  <a className="btn btn--danger" href="tel:1968"><PhoneIcon /> 1968</a>
                  <a className="btn btn--secondary" href="tel:110"><PhoneIcon /> 110</a>
                </div>
                <Link to={`/${state.service}/highway`} className="link small">
                  {isRescue ? '國道安全步驟與國道特約拖吊 ›' : '高速公路安全步驟 ›'}
                </Link>
              </div>
              <h2 className="section-title">原廠道路救援</h2>
              <p className="muted small section-sub">多半是免費換備胎或拖吊。其他廠牌請查看保養手冊或車上的救援貼紙。</p>
              <ul className="shop-list">{result.oem.map((s) => <RescueCard key={s.id} shop={s} />)}</ul>
              {isTire ? (
                <>
                  <h2 className="section-title">保險公司道路救援</h2>
                  <p className="muted small section-sub">許多車險附贈免費換備胎、拖吊（依保單），先打這支申告。</p>
                  <InsurerList />
                </>
              ) : null}
            </section>
          ) : null}

          {isRescue ? (
            <p className="footnote muted">
              保險公司救援資料整理日 {rescueDataDate}，免費拖吊里程與次數以你的保單為準。到場救援資料查核日 {dataDateOf('rescue')}，收費以業者報價為準。
            </p>
          ) : (
            <p className="footnote muted">
              資料查核日 {dataDateOf(state.service)}。營業狀態依店家公布的時間推算，價格為行情或起價，實際以店家現場報價為準。
            </p>
          )}
        </aside>

        {hasMapsKey && tab === 'shops' ? (
          <div className="results-map">
            <ResultsMap
              origin={state.origin}
              radiusKm={effectiveRadius}
              results={mapResults}
              activeId={activeId}
              onSelect={selectFromMap}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

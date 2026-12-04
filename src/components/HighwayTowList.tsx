import { useMemo, useState } from 'react';
import type { HighwayTow, LatLng, TowRegion } from '../types';
import { telHref } from '../lib/links';
import { getCurrentPosition } from '../lib/location';
import { getHighwayTow, REGIONS, regionOf, towForRegion } from '../lib/rescue';
import { PhoneIcon } from './Icons';

function TowCard({ t }: { t: HighwayTow }) {
  const sections = t.sections.length ? `區段 ${t.sections.join('、')}` : '區段未標示';
  const size = [t.small ? '小型車' : null, t.large ? '大型車' : null].filter(Boolean).join('・');
  return (
    <li className="card rescue-card rescue-card--tow">
      <div className="shop-card__top">
        <h3 className="shop-card__name">{t.name}</h3>
        <span className="tag tag--kind-tow">國道特約</span>
      </div>
      <div className="shop-card__meta">
        {size ? <span className="tag">{size}</span> : null}
        <span className="muted small">{t.county ?? ''}・{sections}</span>
        {t.needsCheck ? <span className="tag tag--warn">官方名單有兩支電話</span> : null}
      </div>
      {t.aka.length ? <p className="muted small">同一支電話也登記為：{t.aka.join('、')}</p> : null}
      <div className="actions">
        {t.tollFree ? <a className="btn btn--primary" href={telHref(t.tollFree)}><PhoneIcon /> {t.tollFree}</a> : null}
        {t.phone ? <a className="btn btn--secondary" href={telHref(t.phone)}><PhoneIcon /> {t.phone}</a> : null}
      </div>
      {t.altPhones.length ? (
        <p className="muted small">
          打不通可試：{t.altPhones.map((p, i) => (
            <span key={p}>{i > 0 ? '、' : ''}<a className="link" href={telHref(p)}>{p}</a></span>
          ))}
        </p>
      ) : null}
    </li>
  );
}

/** 高速公路局國道特約拖吊業者：依北／中／南／國 5 分組，有位置時由近到遠 */
export function HighwayTowList({ origin }: { origin?: LatLng | null }) {
  const [pos, setPos] = useState<LatLng | null>(origin ?? null);
  const [region, setRegion] = useState<TowRegion | null>(() => (origin ? regionOf(origin) : null));
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const list = useMemo(() => (region ? towForRegion(getHighwayTow(), region, pos) : []), [region, pos]);

  async function locate() {
    setLocating(true);
    setError(null);
    try {
      const p = await getCurrentPosition();
      setPos(p);
      const r = regionOf(p);
      if (r) setRegion(r);
      else setError('你所在的縣市沒有國道，請直接選路段。');
    } catch (e) {
      setError(e instanceof Error ? e.message : '定位失敗，請直接選路段。');
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="tow">
      <p className="info-box">
        在國道上故障或發生事故，撥 <strong>1968</strong> 或 <strong>110</strong> 通報後，通常會由國道警察通知該路段的特約拖吊業者到場，依高速公路局公告的標準收費。也可以直接聯絡下列業者。
      </p>
      <div className="chips" role="group" aria-label="選擇國道路段">
        {REGIONS.map((r) => (
          <button key={r.key} className={`chip${region === r.key ? ' chip--on' : ''}`} aria-pressed={region === r.key} onClick={() => setRegion(r.key)}>
            {r.label}
          </button>
        ))}
        <button className="chip" onClick={locate} disabled={locating}>{locating ? '定位中…' : '📍 用我的位置'}</button>
      </div>
      {error ? <p className="error" role="alert">{error}</p> : null}
      {!region ? <p className="muted small">選你所在的路段，就會列出那一段的特約拖吊業者。</p> : null}
      {region === 'n5' ? (
        <p className="notice">國道 5 號目前名單只有 1 家，而且是 110 年版資料，請以 1968 或國道警察指派為準。</p>
      ) : null}
      {list.length ? <ul className="shop-list">{list.map((t) => <TowCard key={t.id} t={t} />)}</ul> : null}
      <p className="muted small">
        資料來源：高速公路局國道特約拖吊業者名單（{getHighwayTow()[0]?.dataDate} 整理）。路段分組是依名單整理的推估（區段 1–2 北部、3–4 中部、5–6 南部、7 國道 5 號），實際以 1968 或國道警察指派為準。
      </p>
    </div>
  );
}

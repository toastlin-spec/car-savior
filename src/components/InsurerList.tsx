import { useState } from 'react';
import type { Insurer } from '../types';
import { telHref } from '../lib/links';
import { getInsurers, loadMyInsurer, saveMyInsurer, towKmLabel } from '../lib/rescue';
import { PhoneIcon } from './Icons';

interface CardProps {
  insurer: Insurer;
  mine?: boolean;
  expanded: boolean;
  onToggle: () => void;
  onMine: (on: boolean) => void;
}

function InsurerCard({ insurer: i, mine, expanded, onToggle, onMine }: CardProps) {
  const [main, ...others] = i.hotlines;
  const km = towKmLabel(i);
  const detailsId = `ins-${i.id}`;
  return (
    <li className={`card insurer-card${mine ? ' insurer-card--mine' : ''}`}>
      <div className="shop-card__top">
        <h3 className="shop-card__name">{i.name}</h3>
        {mine ? <span className="tag tag--mine">我的保險公司</span> : null}
      </div>
      <div className="shop-card__meta">
        {i.is24h ? <span className="tag tag--ok">24 小時</span> : null}
        {km ? <span className="tag">{km}</span> : null}
        {main.label ? <span className="muted small">救援廠商：{main.label}</span> : null}
      </div>
      <div className="actions actions--single">
        <a className="btn btn--primary" href={telHref(main.number)}>
          <PhoneIcon /> 撥打 {main.number}
        </a>
      </div>
      {i.ext ? <p className="insurer-card__ext">{i.ext}</p> : null}
      <button className="link insurer-card__toggle" aria-expanded={expanded} aria-controls={detailsId} onClick={onToggle}>
        {expanded ? '收起條件 ▴' : '看免費拖吊條件 ▾'}
      </button>
      {expanded ? (
        <div id={detailsId} className="insurer-card__details">
          <dl className="info-list">
            {i.freeTowing ? (<div><dt>免費條件</dt><dd>{i.freeTowing}</dd></div>) : null}
            {others.length ? (
              <div>
                <dt>其他專線</dt>
                <dd>
                  {others.map((h) => (
                    <a key={h.number} className="link" href={telHref(h.number)}>
                      {h.number}{h.label ? `（${h.label}）` : ''}
                    </a>
                  ))}
                </dd>
              </div>
            ) : null}
            {i.hours && i.hours !== '24小時' ? (<div><dt>服務時間</dt><dd>{i.hours}</dd></div>) : null}
            {i.vendors ? (<div><dt>合作救援</dt><dd>{i.vendors}</dd></div>) : null}
            {i.customerService && i.customerService !== main.number ? (
              <div><dt>客服</dt><dd><a className="link" href={telHref(i.customerService)}>{i.customerService}</a></dd></div>
            ) : null}
          </dl>
          {i.tips.length ? (
            <ul className="tips">
              {i.tips.map((t) => <li key={t}>{t}</li>)}
            </ul>
          ) : null}
          <p className="muted small">免費條件以你的保單為準。資料來源：{i.source}（{i.dataDate}）</p>
          <button className="btn btn--ghost" onClick={() => onMine(!mine)}>
            {mine ? '不是我的保險公司' : '⭐ 設為我的保險公司'}
          </button>
        </div>
      ) : null}
    </li>
  );
}

/** 產險公司道路救援：可記住「我的保險公司」，下次排在最上面 */
export function InsurerList({ highway = false }: { highway?: boolean }) {
  const insurers = getInsurers();
  const [mine, setMine] = useState<string | null>(() => loadMyInsurer());
  const [open, setOpen] = useState<string | null>(null);
  const my = insurers.find((i) => i.id === mine);

  const setMineTo = (id: string | null) => {
    saveMyInsurer(id);
    setMine(id);
    setOpen(null);
  };
  const card = (i: Insurer) => (
    <InsurerCard
      key={i.id}
      insurer={i}
      mine={i.id === mine}
      expanded={open === i.id}
      onToggle={() => setOpen(open === i.id ? null : i.id)}
      onMine={(on) => setMineTo(on ? i.id : null)}
    />
  );

  return (
    <div className="insurers">
      <p className="info-box">
        先打<strong>保險公司救援專線</strong>申告，再讓拖吊車拖。部分保險公司規定沒先申告就不給付。
        {highway ? <>國道上由警方通知的拖吊車先拖走的話，<strong>保留三聯單</strong>，可依各家規定申請退費。</> : null}
      </p>
      {my ? (
        <ul className="shop-list">{card(my)}</ul>
      ) : (
        <p className="muted small">不知道是哪一家？看保險卡、保單或保險公司 App。點「看免費拖吊條件」可以設為我的保險公司，下次排在最上面。</p>
      )}
      <ul className="shop-list">{insurers.filter((i) => i.id !== mine).map(card)}</ul>
    </div>
  );
}

/** 首頁用：已設定我的保險公司時，一鍵撥號 */
export function MyInsurerQuick() {
  const id = loadMyInsurer();
  const my = getInsurers().find((i) => i.id === id);
  if (!my) return null;
  const main = my.hotlines[0];
  return (
    <section className="card my-insurer">
      <p className="muted small">我的保險公司</p>
      <h2>{my.name} 道路救援</h2>
      <a className="btn btn--primary" href={telHref(main.number)}><PhoneIcon /> 撥打 {main.number}</a>
      {my.ext ? <p className="insurer-card__ext">{my.ext}</p> : null}
    </section>
  );
}

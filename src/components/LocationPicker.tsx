import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Origin, ServiceType } from '../types';
import { hasMapsKey } from '../lib/config';
import { countyCenters } from '../lib/geo';
import { getCurrentPosition } from '../lib/location';
import { DEFAULT_FILTERS, resultsPath } from '../lib/searchParams';
import { getShops } from '../lib/shopRepository';
import { AddressSearch } from './AddressSearch';
import { LocateIcon } from './Icons';

export function LocationPicker({ service }: { service: ServiceType }) {
  const navigate = useNavigate();
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // 道路救援沒有店面，縣市清單用全部資料
  const counties = useMemo(() => countyCenters(getShops(service === 'rescue' ? undefined : service)), [service]);

  const go = (origin: Origin) =>
    navigate(resultsPath({ origin, radiusKm: 10, service, filters: DEFAULT_FILTERS }));

  async function locate() {
    setLocating(true);
    setError(null);
    try {
      const p = await getCurrentPosition();
      go({ ...p, label: '你的位置' });
    } catch (e) {
      setError(e instanceof Error ? e.message : '定位失敗，請改用輸入地址或選縣市。');
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="location-picker">
      <button className="btn btn--cta" onClick={locate} disabled={locating}>
        <LocateIcon width={24} height={24} />
        {locating ? '定位中…' : service === 'rescue' ? '用我的位置找救援' : '用我的位置找店'}
      </button>
      {error ? <p className="error" role="alert">{error}</p> : null}

      <div className="divider"><span>或</span></div>

      {hasMapsKey ? <AddressSearch onPick={go} /> : null}

      <label className="select-wrap">
        <span className="muted">{hasMapsKey ? '也可以直接選縣市' : '選擇所在縣市'}</span>
        <select
          defaultValue=""
          onChange={(e) => {
            const c = counties.find((x) => x.county === e.target.value);
            if (c) go({ ...c.center, label: c.county });
          }}
        >
          <option value="" disabled>請選擇縣市</option>
          {counties.map((c) => (
            <option key={c.county} value={c.county}>{c.county}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
